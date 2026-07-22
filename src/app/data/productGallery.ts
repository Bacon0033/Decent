import { publicAsset } from '../lib/publicAsset';

const galleryImages = [
  {
    src: '/images/de1-gallery/de1pro-black-wood.jpg',
    alt: 'Black DE1 Pro with wood portafilter handles',
  },
  {
    src: '/images/de1-gallery/de1pro-black.jpg',
    alt: 'Black DE1 Pro with the live extraction screen visible',
  },
  {
    src: '/images/de1-gallery/de1pro-white.webp',
    alt: 'White DE1 Pro with wood portafilter handles',
  },
  {
    src: '/images/de1-gallery/de1pro-cafe.jpg',
    alt: 'DE1 Pro installed on a working coffee bar',
  },
  {
    src: '/images/de1-gallery/de1pro-workstation.jpg',
    alt: 'DE1 Pro in a complete home espresso workstation',
  },
  {
    src: '/images/de1-gallery/de1xl-home.jpg',
    alt: 'Black DE1 machine on a bright home kitchen island',
  },
  {
    src: '/images/de1-gallery/de1-filter-brew.webp',
    alt: 'DE1 machine brewing filter coffee into a glass server',
  },
  {
    src: '/images/de1-gallery/de1-transparent.jpg',
    alt: 'Transparent-sided DE1 machine showing its internal components',
  },
];

export const productGallery = galleryImages.map((image) => ({
  ...image,
  src: publicAsset(image.src),
}));
