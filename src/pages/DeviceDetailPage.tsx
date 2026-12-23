import { Link, useParams } from 'react-router';

export function DeviceDetailPage() {
  const { deviceId } = useParams();
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{deviceId}</h1>
      <p>The detail view and chart are the next step.</p>
      <Link to="/devices" className="underline">
        Back to devices
      </Link>
    </>
  );
}
