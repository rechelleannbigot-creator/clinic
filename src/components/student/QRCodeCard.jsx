import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, QrCode } from "lucide-react";

// The QR value is only the student's patient ID, so scanning it exposes no medical data;
// clinic staff must sign in to open the record.
function QRCodeCard({ patientId, studentId, name, loading = false, error = "" }) {
  const canvasBox = useRef(null);

  const download = () => {
    const canvas = canvasBox.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `student-qr-${studentId || patientId}.png`;
    link.click();
  };

  return (
    <div className="sdash-qr">
      <dl className="sdash-qr-details">
        <div><dt>Student Name</dt><dd>{loading ? "Loading…" : name || "Not available"}</dd></div>
        <div><dt>Student ID</dt><dd>{loading ? "Loading…" : studentId || "Not available"}</dd></div>
      </dl>

      <div className="sdash-qr-box" ref={canvasBox}>
        {patientId ? (
          <QRCodeCanvas value={patientId} size={168} level="H" marginSize={2} bgColor="#FFFFFF" fgColor="#000000" role="img" aria-label="Your clinic identification QR code" />
        ) : (
          <div className="sdash-qr-placeholder" role={error ? "alert" : "status"}>
            <QrCode size={40} aria-hidden="true" />
            <span>{loading ? "Loading your QR code…" : error || "No QR code is available for your account yet."}</span>
          </div>
        )}
      </div>

      <p className="sdash-qr-note">This QR code identifies only you. It does not contain your medical information.</p>

      <button type="button" className="sdash-button" onClick={download} disabled={!patientId}>
        <Download size={17} aria-hidden="true" /> Download QR Code
      </button>
    </div>
  );
}

export default QRCodeCard;
