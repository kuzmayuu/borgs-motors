<?php
declare(strict_types=1);

/** Canoy: company profile, branches and shop services. */
final class BusinessService
{
    public function __construct(
        private readonly BusinessInfoRepository $info,
        private readonly ContactNumberRepository $contacts,
        private readonly BranchRepository $branches,
        private readonly ShopServiceRepository $shopServices,
    ) {
    }

    public static function create(): self
    {
        $db = Database::connection();
        return new self(new BusinessInfoRepository($db), new ContactNumberRepository($db),
            new BranchRepository($db), new ShopServiceRepository($db));
    }

    /** The company profile with its contact numbers, or null if borgs_db.sql was not imported. */
    public function profile(): ?BusinessInfo
    {
        $info = $this->info->findFirst();
        return $info?->withContacts($this->contacts->findAll());
    }

    /** @return Branch[] */
    public function branches(): array
    {
        return $this->branches->findAll();
    }

    /** @return ShopService[] */
    public function shopServices(): array
    {
        return $this->shopServices->findAll();
    }
}
