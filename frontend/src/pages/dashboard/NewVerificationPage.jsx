import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Loader2,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import DashboardCard from '../../components/DashboardCard';
import { useToast } from '../../context/ToastContext';
import {
  triggerVerification,
  uploadEvidence,
} from '../../services/evidenceService';
import {
  ALLOWED_EVIDENCE_TYPES,
  EVIDENCE_CATEGORIES,
  MAX_EVIDENCE_FILES,
  MAX_EVIDENCE_FILE_SIZE,
} from '../../utils/constants';

const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const NewVerificationPage = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(EVIDENCE_CATEGORIES[0]);
  const [files, setFiles] = useState([]);
  const [replaceIndex, setReplaceIndex] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('idle'); // idle | uploading | verifying
  const [uploadProgress, setUploadProgress] = useState(0);

  const validateAndPrepareFiles = (incomingList) => {
    const valid = [];
    for (const file of incomingList) {
      if (!ALLOWED_EVIDENCE_TYPES.includes(file.type)) {
        setError(
          `Unsupported format "${file.name}". Only PDF, PNG, JPG, and JPEG files are allowed.`
        );
        continue;
      }
      if (file.size > MAX_EVIDENCE_FILE_SIZE) {
        setError(
          `"${file.name}" exceeds the 10 MB per-file size limit.`
        );
        continue;
      }
      valid.push({
        file,
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : null,
      });
    }
    return valid;
  };

  const handleAddFiles = (fileList) => {
    setError('');
    const incoming = Array.from(fileList || []);
    const prepared = validateAndPrepareFiles(incoming);
    if (prepared.length === 0) return;

    setFiles((prev) => {
      const combined = [...prev, ...prepared];
      if (combined.length > MAX_EVIDENCE_FILES) {
        setError(`You can attach at most ${MAX_EVIDENCE_FILES} files per submission.`);
        return combined.slice(0, MAX_EVIDENCE_FILES);
      }
      return combined;
    });
  };

  const handleReplaceFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || replaceIndex === null) return;
    setError('');
    const prepared = validateAndPrepareFiles([file]);
    if (prepared.length === 0) return;

    setFiles((prev) => {
      const next = [...prev];
      if (next[replaceIndex]?.previewUrl) {
        URL.revokeObjectURL(next[replaceIndex].previewUrl);
      }
      next[replaceIndex] = prepared[0];
      return next;
    });
    setReplaceIndex(null);
    e.target.value = '';
  };

  const handleRemoveFile = (index) => {
    setFiles((prev) => {
      const target = prev[index];
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer?.files?.length) {
      handleAddFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();

    if (trimmedTitle.length < 3) {
      setError('Evidence title must be at least 3 characters.');
      return;
    }

    if (files.length === 0) {
      setError('Please attach at least one PDF, PNG, or JPEG file.');
      return;
    }

    setError('');
    setStage('uploading');
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('title', trimmedTitle);
      formData.append('description', description.trim());
      formData.append('category', category);
      for (const item of files) {
        formData.append('files', item.file);
      }

      const uploadRes = await uploadEvidence(formData, (progressEvent) => {
        if (progressEvent.total) {
          const pct = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(pct);
        }
      });

      const evidenceId = uploadRes.data?.evidence?._id;
      if (!evidenceId) {
        throw new Error('Upload succeeded but evidence ID was not returned.');
      }

      if (uploadRes.data?.duplicateDetected) {
        addToast({
          type: 'info',
          title: 'Duplicate Hash Detected',
          message: 'An identical file hash exists in prior records.',
        });
      }

      setStage('verifying');
      await triggerVerification(evidenceId);

      addToast({
        type: 'success',
        title: 'Verification Complete',
        message: 'Technical inspection and verification report are ready.',
      });

      navigate(`/dashboard/evidence/${evidenceId}/result`);
    } catch (err) {
      setError(err.message || 'Evidence submission failed. Please try again.');
      setStage('idle');
    }
  };

  if (stage === 'verifying') {
    return (
      <DashboardCard
        title="Processing Verification"
        subtitle="Running deterministic integrity, metadata, and text inspection"
        icon={ShieldCheck}
      >
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-clarivo-cyan/50 bg-clarivo-darkPurple/70 shadow-neon-cyan">
            <Loader2 className="h-8 w-8 animate-spin text-clarivo-cyan" />
          </div>
          <h3 className="mt-5 font-serif text-2xl font-semibold text-clarivo-text">
            Analyzing Digital Evidence...
          </h3>
          <p className="mt-2 max-w-md text-sm text-clarivo-muted">
            Checking SHA-256 hashes, binary file signatures, embedded metadata,
            and extractable text consistency.
          </p>
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard
      title="New Verification"
      subtitle="Submit digital evidence for structured integrity and consistency inspection"
      icon={PlusCircle}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="evidence-title"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
            >
              Evidence Title
            </label>
            <input
              id="evidence-title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Q4 Vendor Payment Receipt"
              className="input-field"
            />
          </div>

          <div>
            <label
              htmlFor="evidence-category"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
            >
              Evidence Category
            </label>
            <select
              id="evidence-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
            >
              {EVIDENCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-clarivo-surface">
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="evidence-description"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
          >
            Context / Description (Optional)
          </label>
          <textarea
            id="evidence-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe where this evidence originated and what needs to be verified..."
            className="input-field resize-none"
          />
        </div>

        {/* Drag & Drop Area */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
            Evidence Files (PDF, PNG, JPG, JPEG &middot; Max 10 MB each, up to 5 files)
          </label>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              dragActive
                ? 'border-clarivo-cyan bg-clarivo-darkPurple/50'
                : 'border-clarivo-border bg-clarivo-bg/60 hover:border-clarivo-violet/60'
            }`}
          >
            <UploadCloud className="h-10 w-10 text-clarivo-cyan" />
            <p className="mt-3 text-sm font-medium text-clarivo-text">
              Drag and drop evidence files here
            </p>
            <p className="mt-1 text-xs text-clarivo-muted">
              Files are stored privately and never exposed via public URLs
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary mt-4"
            >
              Browse Files
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              onChange={(e) => {
                handleAddFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              onChange={handleReplaceFile}
              className="hidden"
            />
          </div>
        </div>

        {/* Selected Files Preview List */}
        {files.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-clarivo-muted">
              Attached Files ({files.length}/{MAX_EVIDENCE_FILES})
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {files.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-clarivo-border bg-clarivo-bg/80 p-3"
                >
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-12 w-12 shrink-0 rounded-lg object-cover border border-clarivo-border"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-clarivo-darkPurple text-clarivo-cyan border border-clarivo-border">
                      {item.file.type === 'application/pdf' ? (
                        <FileText className="h-5 w-5" />
                      ) : (
                        <ImageIcon className="h-5 w-5" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-clarivo-text">
                      {item.file.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-clarivo-muted">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceIndex(idx);
                        replaceInputRef.current?.click();
                      }}
                      className="rounded-lg p-1.5 text-clarivo-muted hover:bg-clarivo-darkPurple hover:text-clarivo-cyan"
                      title="Replace file"
                      aria-label={`Replace ${item.file.name}`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(idx)}
                      className="rounded-lg p-1.5 text-clarivo-muted hover:bg-red-950/40 hover:text-red-300"
                      title="Remove file"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload Progress Indicator */}
        {stage === 'uploading' && (
          <div className="rounded-xl border border-clarivo-border bg-clarivo-bg/80 p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-clarivo-text">
                Uploading securely...
              </span>
              <span className="text-clarivo-cyan">{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-clarivo-surface">
              <div
                className="h-full bg-gradient-to-r from-clarivo-royal to-clarivo-cyan transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={stage !== 'idle'}
          className="btn-primary px-6 py-3"
        >
          {stage === 'uploading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading Evidence...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Upload &amp; Run Verification
            </>
          )}
        </button>
      </form>
    </DashboardCard>
  );
};

export default NewVerificationPage;
