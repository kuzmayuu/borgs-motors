/** "0956 150 6729" -> "tel:09561506729" */
export const telHref = (number) => 'tel:' + number.replace(/\s/g, '')

/** Embeddable Google Maps URL for an address. */
export const mapEmbedUrl = (name, address) =>
  `https://www.google.com/maps?q=${encodeURIComponent(`${name}, ${address}`)}&output=embed`
