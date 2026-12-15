/**
 * Reduz a foto no próprio celular antes de enviar (lado maior 1600px, JPEG ~80%).
 * Uma foto de 4–8 MB vira ~300 KB: envia rápido no 3G/4G do campo e não esbarra
 * no limite de upload do PHP. Se o navegador não conseguir abrir (ex.: HEIC no
 * Chrome do computador), manda o arquivo original.
 */
export async function comprimirFoto(arquivo: File, ladoMax = 1600, qualidade = 0.8): Promise<File> {
    if (!arquivo.type.startsWith('image/') || arquivo.type === 'image/gif') return arquivo;
    try {
        const bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' } as ImageBitmapOptions);
        const escala = Math.min(1, ladoMax / Math.max(bmp.width, bmp.height));
        if (escala === 1 && arquivo.size < 600 * 1024) return arquivo;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bmp.width * escala);
        canvas.height = Math.round(bmp.height * escala);
        canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', qualidade));
        if (!blob || blob.size >= arquivo.size) return arquivo;
        return new File([blob], arquivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: Date.now() });
    } catch {
        return arquivo;
    }
}

export function comprimirFotos(arquivos: FileList | File[] | null): Promise<File[]> {
    return Promise.all(Array.from(arquivos ?? []).map((a) => comprimirFoto(a)));
}
