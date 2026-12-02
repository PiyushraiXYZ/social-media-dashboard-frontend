import { Alert } from '../../../components/ui/Alert/Alert.jsx';

export function MediaPanel({ mediaUrl }) {
  return mediaUrl
    ? <img src={mediaUrl} alt="Post media" className="max-h-96 w-full rounded-lg object-contain" />
    : <Alert tone="info">No media URL was returned for this post.</Alert>;
}
