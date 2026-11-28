import { isExternalMirrorableUrl } from './themes';

export { isExternalMirrorableUrl };

/**
 * Redimensiona e comprime imagens selecionadas ou coladas (Ctrl+V) antes de enviar,
 * convertendo formatos como .webp/.png em JPEG universal e mantendo o banco leve.
 */
export async function compressImageFile(
  file: Blob,
  maxDimension = 720,
  quality = 0.8,
  backgroundFill = '#ffffff',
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

  // Garante fundo limpo ao converter .webp/.png com transparência para JPEG universal
  ctx.fillStyle = backgroundFill;
  ctx.fillRect(0, 0, width, height);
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
  backgroundFill = '#ffffff',
): Promise<{ url: string; storedInCloud: boolean }> {
  const compressedDataUrl = await compressImageFile(file, maxDimension, quality, backgroundFill);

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

/**
 * Tenta espelhar uma URL externa (.webp, Discord, etc.) no Supabase Storage pelo servidor
 * para evitar bloqueio de hotlink, cache local ou expiração entre dispositivos dos amigos.
 */
export async function mirrorExternalImageUrl(
  imageUrl: string,
): Promise<{ url: string; mirrored: boolean; message?: string }> {
  const trimmed = imageUrl.trim();
  if (!isExternalMirrorableUrl(trimmed)) {
    return { url: trimmed, mirrored: false };
  }

  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl: trimmed }),
    });
    const data = (await response.json()) as {
      url?: string | null;
      mirrored?: boolean;
      message?: string;
    };
    if (response.ok && data.url) {
      return { url: data.url, mirrored: true };
    }
    return { url: trimmed, mirrored: false, message: data.message };
  } catch {
    return {
      url: trimmed,
      mirrored: false,
      message: 'Sem conexão para fixar esta imagem na nuvem agora.',
    };
  }
}
