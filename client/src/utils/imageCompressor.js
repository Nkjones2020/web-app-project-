/**
 * Compresses an uploaded image file on the client using HTML5 Canvas.
 * Produces a base64 JPEG string typically under 100-150 KB.
 *
 * @param {File} file - Original image file from input
 * @param {number} maxWidth - Max width in pixels (default 800)
 * @param {number} maxHeight - Max height in pixels (default 800)
 * @param {number} quality - JPEG compression quality (0.0 to 1.0)
 * @returns {Promise<string>} Base64 Data URL string
 */
export function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Please select a valid image file.'));
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;

      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to compressed JPEG data URL
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };

      img.onerror = (err) => reject(new Error('Failed to load image for compression.'));
    };

    reader.onerror = (err) => reject(new Error('Failed to read image file.'));
  });
}

