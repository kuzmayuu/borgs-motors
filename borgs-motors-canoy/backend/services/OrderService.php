<?php
declare(strict_types=1);

/**
 * Repolidon: checkout orders and the admin order list.
 * Prices always come from the database (never from the browser), and stock is checked before saving.
 */
final class OrderService
{
    public const MAX_LINES = 50;
    public const MAX_QUANTITY = 99;

    public function __construct(
        private readonly OrderRepository $orders,
        private readonly ProductRepository $products,
    ) {
    }

    public static function create(): self
    {
        $db = Database::connection();
        return new self(new OrderRepository($db), new ProductRepository($db));
    }

    /* ------------------------------------------------------------ checkout */

    /**
     * Validates the checkout form and cart, then saves the order.
     * @param array $b { customerName, contactNumber, items: [{ productId, quantity }] }
     * @return string the reference number (the only thing a customer gets back)
     */
    public function placeOrder(array $b): string
    {
        $errors = [];
        $name = self::cleanName($b['customerName'] ?? '');
        $phone = self::cleanPhone($b['contactNumber'] ?? '');
        if (($e = self::nameError($name)) !== null) {
            $errors['customerName'] = $e;
        }
        if (($e = self::phoneError($phone)) !== null) {
            $errors['contactNumber'] = $e;
        }

        // productId => quantity (the same product listed twice is merged). Prices from the browser are ignored.
        $qty = [];
        $items = $b['items'] ?? null;
        if (!is_array($items) || $items === []) {
            $errors['items'] = 'Your cart is empty. Add a product first.';
        } elseif (count($items) > self::MAX_LINES) {
            $errors['items'] = 'Too many different products in one order.';
        } else {
            foreach ($items as $it) {
                $pid = is_array($it) && is_numeric($it['productId'] ?? null) ? (int) $it['productId'] : 0;
                $q = is_array($it) && is_numeric($it['quantity'] ?? null) ? (int) $it['quantity'] : 0;
                if ($pid < 1 || $q < 1 || $q > self::MAX_QUANTITY) {
                    $errors['items'] = 'A product or quantity in your cart is not valid.';
                    break;
                }
                $qty[$pid] = ($qty[$pid] ?? 0) + $q;
            }
        }
        if ($errors !== []) {
            throw new ApiException(422, 'Please check your details.', $errors);
        }

        $products = $this->products->findShownByIds(array_keys($qty));
        foreach ($qty as $pid => $q) {
            $p = $products[$pid] ?? null;
            if ($p === null) {
                $msg = 'A product in your cart is no longer sold. Please review your cart.';
                throw new ApiException(422, $msg, ['items' => $msg]);
            }
            if ($p->stock < $q) {
                $msg = $p->stock <= 0
                    ? $p->name . ' is out of stock. Please remove it from your cart.'
                    : 'Only ' . $p->stock . ' of ' . $p->name . ' left. Please lower the quantity.';
                throw new ApiException(422, $msg, ['items' => $msg]);
            }
        }

        $total = 0.0;
        $lines = [];
        foreach ($qty as $pid => $q) {
            $total += $products[$pid]->price * $q;
            $lines[] = ['productId' => $pid, 'name' => $products[$pid]->name, 'price' => $products[$pid]->price, 'quantity' => $q];
        }
        return $this->orders->create($name, $phone, round($total, 2), $lines, [self::class, 'makeReference']);
    }

    /* ------------------------------------------------------------ admin */

    /** @return Order[] newest first; an unknown status means "all statuses" */
    public function list(string $status, string $search): array
    {
        return $this->orders->search(in_array($status, Order::STATUSES, true) ? $status : '', $search);
    }

    public function find(int $id): ?Order
    {
        return $id > 0 ? $this->orders->findById($id) : null;
    }

    public function requireOrder(int $id): Order
    {
        return $this->find($id) ?? throw new ApiException(404, 'Order not found.');
    }

    /** Admin edits: status, customer_name, contact_number (any of them). */
    public function update(int $id, array $b): Order
    {
        $current = $this->requireOrder($id);
        $changes = [];
        $errors = [];
        if (array_key_exists('status', $b)) {
            if (!is_string($b['status']) || !in_array($b['status'], Order::STATUSES, true)) {
                $errors['status'] = 'Status must be one of: ' . implode(', ', Order::STATUSES) . '.';
            } elseif ($b['status'] !== $current->status && $b['status'] === 'completed') {
                $errors['status'] = 'An order is completed by taking payment.';
            } elseif ($b['status'] !== $current->status && $current->status === 'completed') {
                $errors['status'] = 'A paid order cannot be changed.';
            } else {
                $changes['status'] = $b['status'];
            }
        }
        if (array_key_exists('customer_name', $b)) {
            $name = self::cleanName($b['customer_name']);
            if (($e = self::nameError($name)) !== null) {
                $errors['customer_name'] = $e;
            } else {
                $changes['customer_name'] = $name;
            }
        }
        if (array_key_exists('contact_number', $b)) {
            $phone = self::cleanPhone($b['contact_number']);
            if (($e = self::phoneError($phone)) !== null) {
                $errors['contact_number'] = $e;
            } else {
                $changes['contact_number'] = $phone;
            }
        }
        if ($errors !== []) {
            throw new ApiException(422, 'Please check the highlighted fields.', $errors);
        }
        if ($changes === []) {
            throw new ApiException(422, 'Nothing to update.');
        }
        $this->orders->update($id, $changes);
        return $this->requireOrder($id);
    }

    /* ------------------------------------------------------------ rules (also used by AdminProductService) */

    /** Trims and turns runs of spaces into one space. */
    public static function cleanName(mixed $v): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', is_string($v) ? $v : ''));
    }

    /** Removes spaces, dashes and brackets: "0917-123 4567" -> "09171234567". */
    public static function cleanPhone(mixed $v): string
    {
        return (string) preg_replace('/[\s\-()]+/', '', is_string($v) ? $v : '');
    }

    public static function nameError(string $name): ?string
    {
        if ($name === '') {
            return 'Please enter your name.';
        }
        $len = mb_strlen($name);
        if ($len < 2 || $len > 120) {
            return 'Name must be 2 to 120 characters.';
        }
        // Letters (any language), spaces and . ' ’ - only. No numbers or other symbols, and at least 2 letters.
        if (!preg_match('/^[\p{L}\p{M}][\p{L}\p{M}\s.\'’-]*$/u', $name) || preg_match_all('/\p{L}/u', $name) < 2) {
            return 'Name can only have letters, spaces and . \' - (no numbers).';
        }
        return null;
    }

    /** Philippine mobile numbers: exactly 11 digits, starting with 09 (09XXXXXXXXX). */
    public static function phoneError(string $phone): ?string
    {
        if ($phone === '') {
            return 'Please enter your contact number.';
        }
        return preg_match('/^09\d{9}$/', $phone) ? null : 'Enter an 11-digit mobile number starting with 09, like 09171234567.';
    }

    /** BM-20261207-K7P4TX (no 0/O/1/I so it is easy to read out over the phone). */
    public static function makeReference(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $code = '';
        for ($i = 0; $i < 6; $i++) {
            $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        return 'BM-' . (new DateTime('now', new DateTimeZone('Asia/Manila')))->format('Ymd') . '-' . $code;
    }
}
