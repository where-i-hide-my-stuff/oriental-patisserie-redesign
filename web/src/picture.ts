const longest = 1200;

// Phone photos are several megabytes. Makes them small enough to upload and quick to load.
// Returns base64, as PUT items/:id/image wants it
export async function smallPicture(file: File) {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error('This file is not a picture the browser can read. Use a JPEG, PNG or WebP picture.');
  }
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d')!;
  // JPEG has no see-through parts: without this they turn black
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
}
