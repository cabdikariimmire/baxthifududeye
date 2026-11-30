/**
 * YouTube Utility Helper
 * Provides robust extraction, validation, and embed URL formatting
 * for standard YouTube videos, shortened links (youtu.be), and YouTube Shorts.
 */

/**
 * Extracts the 11-character YouTube video ID from various URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 *
 * @param {string} url
 * @returns {string|null} 11-char video ID or null
 */
export const getYouTubeVideoId = (url) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const regExp = /(?:youtube(?:-nocookie)?\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = trimmed.match(regExp);
  return match && match[1] ? match[1] : null;
};

/**
 * Checks if the given URL is a valid YouTube video URL.
 *
 * @param {string} url
 * @returns {boolean}
 */
export const isYouTubeUrl = (url) => {
  return Boolean(getYouTubeVideoId(url));
};

/**
 * Formats a YouTube URL into a secure, responsive embed player URL.
 * Ensures the video plays directly inside the application without navigating to YouTube.
 *
 * @param {string} url
 * @param {object} options
 * @param {boolean} options.autoplay - whether to autoplay the video
 * @returns {string|null} Embed URL or null if not a YouTube URL
 */
export const getYouTubeEmbedUrl = (url, { autoplay = false } = {}) => {
  const videoId = getYouTubeVideoId(url);
  if (!videoId) return null;

  const params = new URLSearchParams({
    rel: '0', // Show related videos from the same channel only
    modestbranding: '1',
    playsinline: '1',
    enablejsapi: '1'
  });

  if (autoplay) {
    params.set('autoplay', '1');
  }

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
};

/**
 * Returns the high-resolution thumbnail URL for a YouTube video.
 *
 * @param {string} url
 * @returns {string|null}
 */
export const getYouTubeThumbnail = (url) => {
  const videoId = getYouTubeVideoId(url);
  if (!videoId) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
};
