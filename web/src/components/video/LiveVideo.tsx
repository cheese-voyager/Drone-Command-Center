import { useState } from "react";
import { useBackendUrl } from "../../hooks/useBackendUrl";

export function LiveVideo() {
  const url = useBackendUrl();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const videoSrc = `${url.apiUrl.replace(/\/$/, "")}/video${attempt ? `?retry=${attempt}` : ""}`;

  return (
    <div className="video-frame">
      {failed ? (
        <div className="video-empty" role="status">
          <p>Kamera tidak tersedia. Cek endpoint /video di backend.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Coba lagi
          </button>
        </div>
      ) : (
        <img src={videoSrc} alt="Pratinjau kamera" onError={() => setFailed(true)} />
      )}
    </div>
  );
}
