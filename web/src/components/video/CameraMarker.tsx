/** Garis bantu bidik: empat siku dan tanda tambah di tengah. Tidak menangkap klik. */
export function CameraMarker() {
  return (
    <div className="vp-marker" data-testid="camera-marker" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <b />
    </div>
  );
}
