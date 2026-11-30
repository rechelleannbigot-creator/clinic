import { useAuth } from "../../context/AuthContext";
import { useStudentClinicData } from "../../hooks/useStudentClinicData";
import QRCodeCard from "../../components/student/QRCodeCard";
import SectionCard from "../../components/student/SectionCard";
import { QrCode } from "lucide-react";
import "../../styles/StudentDashboard.css";

function MyQRCode() {
  const { user } = useAuth();
  const { profile, loading, profileError } = useStudentClinicData(user?.uid);
  const name = [profile?.firstName, profile?.middleName, profile?.lastName].filter(Boolean).join(" ");

  return (
    <div className="sdash">
      <header className="sdash-header">
        <h1>My QR Code</h1>
        <p>Show this code to clinic staff to quickly identify yourself.</p>
      </header>
      <div className="sdash-narrow">
        <SectionCard title="Identification QR Code" icon={QrCode}>
          <QRCodeCard patientId={profile?.patientId} studentId={profile?.studentId} name={name} loading={loading} error={profileError} />
        </SectionCard>
      </div>
    </div>
  );
}

export default MyQRCode;
