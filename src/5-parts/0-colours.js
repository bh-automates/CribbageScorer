// Colour sums: mixing, brightness, and the greys of the track.
// A colour here is text like '#12161c': two letters each for red, green and blue.

// the custom sliders work in hue (0 to 360), richness and brightness (0 to 100), and always begin at the colour in use
const colourFromSliders = (hue, richness, brightness) => {
  richness /= 100;
  brightness /= 100;
  const channel = offset => {
    const position = (offset + hue / 60) % 6;
    return Math.round(
      255 * (brightness - brightness * richness * Math.max(0, Math.min(position, 4 - position, 1)))
    )
      .toString(16)
      .padStart(2, '0');
  };
  return '#' + channel(5) + channel(3) + channel(1);
};
// and back again: the hue, richness and brightness of a colour
const slidersFromColour = colour => {
  const [red, green, blue] = [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16) / 255),
    highest = Math.max(red, green, blue),
    lowest = Math.min(red, green, blue),
    spread = highest - lowest;
  return [
    spread
      ? Math.round(
          60 *
            (highest === red
              ? ((green - blue) / spread + 6) % 6
              : highest === green
                ? (blue - red) / spread + 2
                : (red - green) / spread + 4)
        )
      : 0,
    highest ? Math.round((100 * spread) / highest) : 0,
    Math.round(100 * highest)
  ];
};
// how bright a colour looks to the eye, from 0 (black) to 1 (white). Green counts most and blue least. Used to pick
// dark or light words to go on top of a colour
const brightnessOf = colour =>
  [1, 3, 5]
    .map(at => parseInt(colour.slice(at, at + 2), 16) / 255)
    .map(channel => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((sum, channel, at) => sum + channel * [0.2126, 0.7152, 0.0722][at], 0);
// how far two colours stand apart for the eye: 1 is no difference, 21 is black on white. 4.5 is enough for small words
const contrastOf = (one, other) => {
  const brightest = Math.max(brightnessOf(one), brightnessOf(other));
  const darkest = Math.min(brightnessOf(one), brightnessOf(other));
  return (brightest + 0.05) / (darkest + 0.05);
};

// a colour part of the way from one to another: share 0 is the first, 1 is the second
const mixColours = (from, to, share) =>
  '#' +
  [1, 3, 5]
    .map(at =>
      Math.round(
        parseInt(from.slice(at, at + 2), 16) * (1 - share) + parseInt(to.slice(at, at + 2), 16) * share
      )
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
// a grey with a touch of blue, at a lightness from 0 to 100
const greyAt = lightness => {
  const level = lightness / 100,
    tint = 0.11 * Math.min(level, 1 - level),
    twoDigits = channel =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, '0');
  return '#' + twoDigits(level - tint) + twoDigits(level - tint * 0.2) + twoDigits(level + tint);
};
