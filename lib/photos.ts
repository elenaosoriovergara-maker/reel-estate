/**
 * Openly licensed area photos from Wikimedia Commons, stored in /public/photos.
 * Each one must keep its credit visible wherever it is shown (CC BY / CC BY-SA).
 */
export interface Photo {
  src: string;
  author: string;
  license: string;
  page: string;
}

const C = (file: string, author: string, license: string, page: string): Photo => ({ src: `/photos/${file}`, author, license, page });

export const PHOTOS: Record<string, Photo> = {
  hero: C("hero.jpg", "Chris Sétian", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Dubai_Marina_At_Night_(251388905).jpeg"),
  "dubai-marina": C("dubai-marina.jpg", "Norlando Pobre", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Dubai_Marina_Skyline.jpg"),
  jlt: C("jlt.jpg", "Molochmeditates", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:JLT_at_Night.jpg"),
  jvc: C("jvc.jpg", "patano", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Highway_in_Dubai_Jumeiran_Village_-_panoramio.jpg"),
  "palm-jumeirah": C("palm-jumeirah.jpg", "Alec Wilson", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Palm_Jumeirah,Dubai_(15048707596).jpg"),
  "business-bay": C("business-bay.jpg", "Imadkayyali", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Business_Bay_at_night.jpg"),
  "downtown-dubai": C("downtown-dubai.jpg", "Gary Bembridge", "CC BY 2.0", "https://commons.wikimedia.org/wiki/File:Burj_Khalifa_Dubai_UAE_(14343083091).jpg"),
  "dubai-hills": C("dubai-hills.jpg", "Alaaeldahshan", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Dubai_Hills_Mall_Arcade.jpg"),
  "al-barsha": C("al-barsha.jpg", "calldrop", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Mosque_in_Albarsha_-_panoramio.jpg"),
  "international-city": C("international-city.jpg", "Bin Al Stroker", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:International_City_-_France_Cluster_-_Dubai_-_United_Arab_Emirates_-_panoramio.jpg"),
  "discovery-gardens": C("discovery-gardens.jpg", "Jpbowen", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Discovery_Gardens_metro_station_sign.jpg"),
};

export function photoFor(slug: string): Photo | null {
  return PHOTOS[slug] ?? null;
}
