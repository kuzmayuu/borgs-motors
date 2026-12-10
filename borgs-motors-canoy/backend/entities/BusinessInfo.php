<?php
declare(strict_types=1);

/** Canoy: the company profile (table business_info) with its contact numbers. */
final class BusinessInfo
{
    /** @param ContactNumber[] $contacts */
    public function __construct(
        public readonly string $name,
        public readonly ?string $fullName,
        public readonly ?string $tagline,
        public readonly ?string $intro,
        public readonly ?string $city,
        public readonly ?string $email,
        public readonly ?string $facebookName,
        public readonly ?string $facebookUrl,
        public readonly string $about,
        public readonly array $contacts = [],
    ) {
    }

    /** @param ContactNumber[] $contacts */
    public static function fromRow(array $r, array $contacts = []): self
    {
        return new self($r['name'], $r['full_name'], $r['tagline'], $r['intro'], $r['city'], $r['email'],
            $r['facebook_name'], $r['facebook_url'], (string) $r['about'], $contacts);
    }

    /** The same profile with its contact numbers attached. @param ContactNumber[] $contacts */
    public function withContacts(array $contacts): self
    {
        return new self($this->name, $this->fullName, $this->tagline, $this->intro, $this->city, $this->email,
            $this->facebookName, $this->facebookUrl, $this->about, $contacts);
    }

    /** About Us paragraphs: they are separated by a blank line in the database. */
    public function aboutParagraphs(): array
    {
        return array_values(array_filter(array_map('trim', preg_split('/\R{2,}/', $this->about))));
    }

    public function toArray(): array
    {
        return [
            'name'         => $this->name,
            'fullName'     => $this->fullName,
            'tagline'      => $this->tagline,
            'intro'        => $this->intro,
            'city'         => $this->city,
            'email'        => $this->email,
            'facebookName' => $this->facebookName,
            'facebookUrl'  => $this->facebookUrl,
            'about'        => $this->aboutParagraphs(),
            'contacts'     => array_map(fn (ContactNumber $c) => $c->toArray(), $this->contacts),
        ];
    }
}
