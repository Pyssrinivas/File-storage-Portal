import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db, storage } from '../firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { UploadCloud, FileText, CheckCircle, AlertTriangle, RefreshCw, Eye } from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [existingRecord, setExistingRecord] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch student's existing resume record from Firestore if it exists
  const fetchExistingRecord = async () => {
    if (!currentUser) return;
    try {
      const docRef = doc(db, 'applicants', currentUser.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setExistingRecord(docSnap.data());
      } else {
        setExistingRecord(null);
      }
    } catch (err) {
      console.error('Error fetching existing record:', err);
    }
  };

  useEffect(() => {
    fetchExistingRecord();
  }, [currentUser]);

  // Client side validation
  const validateFile = (selectedFile: File): boolean => {
    setError('');
    setSuccess('');

    // Restrict exclusively to .pdf
    if (selectedFile.type !== 'application/pdf' && !selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are allowed.');
      return false;
    }

    // Limit to 5MB
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (selectedFile.size > maxSize) {
      setError('File size must be strictly under 5MB.');
      return false;
    }

    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (validateFile(selected)) {
        setFile(selected);
      } else {
        setFile(null);
      }
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selected = e.dataTransfer.files[0];
      if (validateFile(selected)) {
        setFile(selected);
      } else {
        setFile(null);
      }
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !currentUser) {
      setError('Please select a valid PDF file first.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setUploadProgress(0);

    try {
      // 1. Storage Reference Path: resumes/${currentUser.uid}/resume.pdf
      const storagePath = `resumes/${currentUser.uid}/resume.pdf`;
      const storageRef = ref(storage, storagePath);

      // 2. Start Upload Execution
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          setUploadProgress(progress);
        },
        (err) => {
          console.error(err);
          setError(`Upload failed: ${err.message}`);
          setLoading(false);
          setUploadProgress(null);
        },
        async () => {
          // 3. Successful storage upload
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);

          // 4. Database Logging: Set/Update document in Firestore 'applicants'
          const applicantDocRef = doc(db, 'applicants', currentUser.uid);
          const data = {
            uid: currentUser.uid,
            email: currentUser.email,
            resumeUrl: downloadUrl,
            uploadedAt: new Date(),
            fileName: file.name,
          };

          await setDoc(applicantDocRef, data);

          setSuccess('Resume uploaded and recorded successfully!');
          setFile(null);
          setUploadProgress(null);
          setLoading(false);
          fetchExistingRecord(); // Refresh student details
        }
      );
    } catch (err: any) {
      console.error(err);
      setError(`Database syncing error: ${err.message}`);
      setLoading(false);
      setUploadProgress(null);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background graphics */}
      <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-3xl mx-auto space-y-8 relative z-10 animate-fadeIn">
        {/* Title Block */}
        <div className="text-center md:text-left md:flex md:items-center md:justify-between border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-indigo-400 bg-clip-text text-transparent">
              Submit Your Resume
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              Securely upload your CV. We only accept PDF formats under 5 megabytes.
            </p>
          </div>
        </div>

        {/* Info alerts */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-xl flex items-start gap-3">
            <CheckCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Existing Resume Showcase Card */}
        {existingRecord && (
          <div className="bg-slate-900/60 border border-indigo-500/20 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
                <FileText className="h-6 w-6 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-md font-semibold text-slate-200">Current Submitted Resume</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-[200px] sm:max-w-sm truncate" title={existingRecord.fileName}>
                  {existingRecord.fileName}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Uploaded at:{' '}
                  {existingRecord.uploadedAt?.toDate
                    ? existingRecord.uploadedAt.toDate().toLocaleString()
                    : new Date(existingRecord.uploadedAt).toLocaleString()}
                </p>
              </div>
            </div>
            <a
              href={existingRecord.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-indigo-200 border border-slate-700 hover:border-slate-600 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 shadow-sm cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              View Resume
            </a>
          </div>
        )}

        {/* Upload Form Block */}
        <form onSubmit={handleUpload} className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            className={`group relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 ${
              dragActive
                ? 'border-indigo-500 bg-indigo-500/5'
                : 'border-slate-800 hover:border-slate-700 bg-slate-950/20 hover:bg-slate-950/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              accept=".pdf,application/pdf"
              className="hidden"
            />

            <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl group-hover:scale-105 group-hover:border-slate-700 transition-all duration-200 shadow-inner">
              <UploadCloud className={`h-8 w-8 ${dragActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-indigo-400'}`} />
            </div>

            <h3 className="mt-4 text-md font-semibold text-slate-200">
              {file ? 'Selected PDF Document' : 'Drag & Drop PDF Resume here'}
            </h3>
            <p className="mt-2 text-xs text-slate-500">
              {file ? (
                <span className="text-indigo-400 font-medium">{file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
              ) : (
                'or click anywhere inside to browse files'
              )}
            </p>
            <p className="mt-1 text-[10px] text-slate-600 uppercase tracking-widest">
              PDF Format strictly limits to 5.0 MB
            </p>
          </div>

          {/* Upload Progress Tracker */}
          {uploadProgress !== null && (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-400">
                <span>Uploading Files...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-700/50">
                <div
                  className="bg-gradient-to-r from-indigo-600 to-indigo-400 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            {file && (
              <button
                type="button"
                onClick={() => setFile(null)}
                disabled={loading}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 hover:text-slate-200 border border-slate-700 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              disabled={!file || loading}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800/40 disabled:text-slate-500 disabled:opacity-50 disabled:shadow-none text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 flex items-center gap-2 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="h-4 w-4" />
                  <span>{existingRecord ? 'Update Resume' : 'Submit Resume'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
