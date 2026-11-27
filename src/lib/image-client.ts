/**
 * Redimensiona e comprime imagens selecionadas ou coladas (Ctrl+V) antes de enviar,
 * mantendo o banco e a rede leves tanto no Supabase Storage quanto no modo local.
 */
export async function compressImageFile(
  file: Blob,
  maxDimension = 720,
  quality = 0.8,
): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Falha ao ler a imagem selecionada.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Não foi possível processar esta imagem.'));
    image.src = dataUrl;
  });

  const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte a processamento de imagem.');
  }

  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Comprime a imagem no navegador e tenta enviá-la ao Supabase Storage (/api/upload).
 * Se o ambiente estiver no modo local ou o bucket ainda não existir, retorna o data URL comprimido.
 */
export async function uploadCompressedImage(
  file: Blob,
  maxDimension = 720,
  quality = 0.8,
): Promise<{ url: string; storedInCloud: boolean }> {
  const compressedDataUrl = await compressImageFile(file, maxDimension, quality);

  try {
    const blobResponse = await fetch(compressedDataUrl);
    const compressedBlob = await blobResponse.blob();
    const formData = new FormData();
    formData.append('file', compressedBlob, 'somnia-image.jpg');

    const uploadResponse = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    if (uploadResponse.ok) {
      const data = (await uploadResponse.json()) as { url?: string | null };
      if (data.url) {
        return { url: data.url, storedInCloud: true };
      }
    }
  } catch {
    // Fallback silencioso para data URL comprimido
  }

  return { url: compressedDataUrl, storedInCloud: false };
}
