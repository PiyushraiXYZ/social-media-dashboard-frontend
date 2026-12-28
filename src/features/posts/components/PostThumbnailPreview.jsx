import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal/Modal.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { ApprovalPreview } from '../../approval/components/ApprovalPreview.jsx';

function postMediaUrl(post) {
  return post?.media_url || post?.image_url || post?.generated_image_url || null;
}

function postTitle(post) {
  return post?.title || post?.generation_title || post?.original_title || 'Post preview';
}

export function PostThumbnailPreview({ post }) {
  const [open, setOpen] = useState(false);
  const imageUrl = postMediaUrl(post);
  const title = postTitle(post);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Preview post: ${title}`}
        aria-haspopup="dialog"
        className="group/thumb flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600 transition-all duration-200 hover:scale-105 hover:border-indigo-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="h-full w-full object-cover transition-transform duration-200 group-hover/thumb:scale-110" />
        ) : (
          <FileText size={19} aria-hidden="true" />
        )}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        panelClassName="max-w-3xl rounded-2xl"
        contentClassName="!p-4 sm:!p-6"
        footer={<Button variant="outline" onClick={() => setOpen(false)}>Close preview</Button>}
      >
        <ApprovalPreview post={post} showTitle={false} />
      </Modal>
    </>
  );
}
