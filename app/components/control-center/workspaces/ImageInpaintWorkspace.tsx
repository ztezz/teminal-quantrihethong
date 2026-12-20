import { useEffect, useRef, useState, type PointerEvent } from "react";
import { apiClient } from "@/lib/client/api";

export function ImageInpaintWorkspace() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mask = useRef<HTMLCanvasElement | null>(null);
  const original = useRef<HTMLImageElement | null>(null);
  const drawing = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [hasMask, setHasMask] = useState(false);
  const [brush, setBrush] = useState(28);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => { original.current = null; }, []);
  const redraw = () => {
    const target = canvas.current; const image = original.current; const selection = mask.current;
    if (!target || !image || !selection) return;
    const ctx = target.getContext("2d"); if (!ctx) return;
    ctx.clearRect(0, 0, target.width, target.height); ctx.drawImage(image, 0, 0);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(selection, 0, 0); ctx.restore();
  };
  const open = async (file?: File) => {
    if (!file) return;
    setError(""); setResult(""); setHasMask(false); setLoaded(false);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024) throw new Error('Chọn ảnh JPG, PNG hoặc WebP tối đa 4 MB.');
      const bitmap = await createImageBitmap(file);
      try {
        if (bitmap.width * bitmap.height > 4000000) throw new Error('Ảnh tối đa 4 triệu điểm ảnh.');
        const target = canvas.current!; target.width = bitmap.width; target.height = bitmap.height;
        const source = document.createElement('canvas'); source.width = bitmap.width; source.height = bitmap.height;
        source.getContext('2d')!.drawImage(bitmap, 0, 0);
        const image = new Image(); image.src = source.toDataURL('image/png'); await image.decode(); original.current = image;
        const selection = document.createElement('canvas'); selection.width = bitmap.width; selection.height = bitmap.height; mask.current = selection;
        setLoaded(true); redraw();
      } finally { bitmap.close(); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể mở ảnh.'); }
  };
  const paint = (event: PointerEvent<HTMLCanvasElement>, start = false) => {
    if (!loaded || busy || !mask.current || !canvas.current || (!start && !drawing.current)) return;
    const rect = canvas.current.getBoundingClientRect(); const x = (event.clientX - rect.left) * canvas.current.width / rect.width; const y = (event.clientY - rect.top) * canvas.current.height / rect.height;
    const ctx = mask.current.getContext('2d')!; ctx.lineWidth = brush * canvas.current.width / rect.width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#ff3333'; ctx.fillStyle = '#ff3333';
    if (start) { drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId); ctx.beginPath(); ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y); }
    else { ctx.lineTo(x, y); ctx.stroke(); }
    setHasMask(true); setResult(''); redraw();
  };
  const clear = () => { if (!mask.current) return; mask.current.getContext('2d')?.clearRect(0, 0, mask.current.width, mask.current.height); setHasMask(false); setResult(''); redraw(); };
  const run = async () => {
    if (!original.current || !mask.current || busy) return;
    setBusy(true); setError('');
    try {
      const compressed = document.createElement('canvas'); compressed.width = original.current.naturalWidth; compressed.height = original.current.naturalHeight; compressed.getContext('2d')!.drawImage(original.current, 0, 0);
      const image = compressed.toDataURL('image/jpeg', 0.92).split(',')[1]; const selection = mask.current.toDataURL('image/png').split(',')[1];
      if (image.length > 6000000 || selection.length > 2000000) throw new Error('Ảnh quá lớn sau khi xử lý. Hãy chọn ảnh nhỏ hơn.');
      const response = await apiClient.request<{ image: string }>('/api/image-inpaint', { method: 'POST', body: { image, mask: selection } });
      setResult(`data:image/png;base64,${response.image}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Không xử lý được ảnh.'); } finally { setBusy(false); }
  };
  return <section className="h-full overflow-auto p-4 sm:p-6 text-slate-200"><div className="mx-auto max-w-5xl space-y-4">
    <div><h2 className="text-lg font-bold">Chỉnh sửa ảnh nội bộ</h2><p className="text-sm text-slate-400">Chọn ảnh, tô vùng cần xóa rồi xử lý bằng OpenCV trên server. Ảnh gốc không bị ghi đè.</p></div>
    <div className="flex flex-wrap items-center gap-3"><label className="rounded-lg bg-sky-600 px-4 py-2 text-sm cursor-pointer">Chọn ảnh<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => { void open(e.target.files?.[0]); e.target.value = ''; }} /></label><label className="text-sm">Cỡ cọ <input type="range" min="5" max="100" value={brush} onChange={e => setBrush(Number(e.target.value))} /> {brush}</label><button className="rounded-lg border border-slate-600 px-3 py-2 text-sm" disabled={!hasMask || busy} onClick={clear}>Xóa vùng chọn</button><button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm disabled:opacity-40" disabled={!hasMask || busy} onClick={() => void run()}>{busy ? 'Đang xử lý…' : 'Xóa vùng đã tô'}</button>{result && <a className="rounded-lg bg-violet-700 px-4 py-2 text-sm" download="anh-da-chinh-sua.png" href={result}>Tải ảnh kết quả</a>}</div>
    <p className="text-xs text-slate-400">Tối đa 4 MB và 4 triệu điểm ảnh. Kết quả phù hợp nhất với vùng nhỏ, nền đơn giản; ảnh được gửi tới server terminal để xử lý, không gửi dịch vụ AI bên ngoài. Ảnh trong suốt sẽ có nền đen và chi tiết ảnh có thể thay đổi do nén JPEG.</p>
    {error && <p role="alert" className="text-rose-400">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-2"><div><p className="mb-2 text-sm">{loaded ? 'Tô màu đỏ lên vùng cần xóa' : 'Chưa chọn ảnh'}</p><canvas ref={canvas} className="max-w-full h-auto touch-none rounded-lg bg-slate-900" onPointerDown={e => paint(e, true)} onPointerMove={e => paint(e)} onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }} onLostPointerCapture={() => { drawing.current = false; }} /></div>{result && <div><p className="mb-2 text-sm">Kết quả</p>{}<img src={result} alt="Ảnh đã xử lý" className="max-w-full rounded-lg" /></div>}</div>
  </div></section>;
}
