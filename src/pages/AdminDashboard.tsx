import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase/config';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { ShieldAlert, Download, ExternalLink, Archive, Search, RefreshCw, Users, AlertCircle, FileSpreadsheet } from 'lucide-react';
import JSZip from 'jszip';

interface Applicant {
  uid: string;
  email: string;
  resumeUrl: string;
  uploadedAt: any;
  fileName: string;
}

export const AdminDashboard: React.FC = () => {
  const { isAdmin } = useAuth();
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [filteredApplicants, setFilteredApplicants] = useState<Applicant[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [bulkDownloading, setBulkDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchApplicants = async () => {
    setLoading(true);
    setError('');
    try {
      const q = query(collection(db, 'applicants'), orderBy('uploadedAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const list: Applicant[] = [];
      querySnapshot.forEach((doc) => {
        list.push(doc.data() as Applicant);
      });
      setApplicants(list);
      setFilteredApplicants(list);
    } catch (err: any) {
      console.error(err);
      setError(`Failed to fetch applicants: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchApplicants();
    }
  }, [isAdmin]);

  // Handle Search Input Changes
  useEffect(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) {
      setFilteredApplicants(applicants);
      return;
    }
    const filtered = applicants.filter(
      (app) =>
        app.email.toLowerCase().includes(term) ||
        app.fileName.toLowerCase().includes(term)
    );
    setFilteredApplicants(filtered);
  }, [searchTerm, applicants]);

  // Bulk ZIP Generator using JSZip
  const handleBulkDownload = async () => {
    if (applicants.length === 0) {
      setError('There are no applicant resumes to download.');
      return;
    }

    setBulkDownloading(true);
    setError('');
    setSuccess('');

    try {
      const zip = new JSZip();
      
      const fetchPromises = applicants.map(async (applicant) => {
        try {
          // Perform a fetch() to download each resume file blob
          const response = await fetch(applicant.resumeUrl);
          if (!response.ok) {
            throw new Error(`Failed to fetch ${applicant.email}'s resume from storage.`);
          }
          const blob = await response.blob();
          
          // Use student's email as the filename
          const sanitizedEmail = applicant.email.replace(/[^a-zA-Z0-9@.]/g, '_');
          zip.file(`${sanitizedEmail}.pdf`, blob);
        } catch (err: any) {
          console.error(err);
          throw new Error(
            `CORS restriction or network issue fetching: ${applicant.email}. ` +
            `Ensure Firebase Storage CORS is configured.`
          );
        }
      });

      await Promise.all(fetchPromises);

      // Generate the ZIP blob
      const content = await zip.generateAsync({ type: 'blob' });
      
      // Trigger a single download named All_Student_Resumes.zip
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = 'All_Student_Resumes.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setSuccess('Zipped and downloaded all student resumes successfully!');
    } catch (err: any) {
      console.error(err);
      setError(
        err.message || 'An error occurred during ZIP creation. Check console for details.'
      );
    } finally {
      setBulkDownloading(false);
    }
  };

  // Render Access Denied View
  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-950 px-4 py-12 relative overflow-hidden text-slate-100">
        <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-red-500/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 text-center relative z-10">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-500/10 border border-red-500/20 mb-6 text-red-500">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-100 tracking-tight">Access Denied</h2>
          <p className="mt-3 text-slate-400 text-sm leading-relaxed">
            You do not possess the required administrator privileges to view this portal. If you believe this is an error, please sign out and sign in using administrative credentials.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-6 relative z-10 animate-fadeIn">
        
        {/* Header Dashboard section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-indigo-400 bg-clip-text text-transparent">
              Admin Portal
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              Browse submitted resumes, search applicants, and execute bulk exports.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchApplicants}
              disabled={loading}
              title="Refresh Records"
              className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-slate-200 transition-colors duration-150 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={handleBulkDownload}
              disabled={loading || bulkDownloading || applicants.length === 0}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800/40 disabled:text-slate-500 disabled:opacity-50 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              {bulkDownloading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Zipping Resumes...</span>
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4" />
                  <span>Bulk Download All ({applicants.length})</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Stats segment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Total Applicants</span>
              <h4 className="text-2xl font-bold text-slate-200 mt-0.5">{applicants.length}</h4>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 uppercase tracking-widest font-semibold">ZIP Exporter Status</span>
              <h4 className="text-sm font-semibold text-slate-200 mt-1">Ready for Download</h4>
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-1 bg-slate-900/40 border border-slate-850 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Storage CORS Reminder</span>
              <h4 className="text-[11px] text-slate-400 leading-normal mt-1 font-medium">
                Set bucket CORS to allow origin domain to download blobs properly.
              </h4>
            </div>
          </div>
        </div>

        {/* Dynamic Alerts */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl flex flex-col gap-2">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {error.includes('CORS') && (
              <div className="text-xs text-slate-400 pl-8 mt-1 leading-relaxed">
                <strong>To fix CORS in Firebase Storage:</strong> Deploy a `cors.json` configuration file via gsutil:
                <code className="block mt-1 bg-slate-950 p-2 rounded border border-slate-850 font-mono text-[10px] select-all whitespace-pre-wrap">
                  {`[` +
                  `\\n  {` +
                  `\\n    "origin": ["*"],` +
                  `\\n    "method": ["GET"],` +
                  `\\n    "maxAgeSeconds": 3600` +
                  `\\n  }` +
                  `\\n]`}
                </code>
                Run: <code className="bg-slate-950 px-1 py-0.5 rounded font-mono text-[10px]">gsutil cors set cors.json gs://YOUR_BUCKET_NAME</code>
              </div>
            )}
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm rounded-xl flex items-start gap-3">
            <Archive className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Applicants search and listing table block */}
        <div className="bg-slate-900/30 border border-slate-850 rounded-2xl overflow-hidden shadow-xl">
          {/* Table Search Panel */}
          <div className="p-5 border-b border-slate-850 flex items-center justify-between gap-4">
            <div className="relative w-full max-w-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by student email or file name..."
                className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-100 rounded-xl placeholder-slate-600 transition-all duration-200 outline-none text-sm"
              />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Showing {filteredApplicants.length} of {applicants.length} records
            </span>
          </div>

          {/* Scannable Data Table */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin" />
              <span className="text-sm text-slate-400 font-medium">Fetching applicant list...</span>
            </div>
          ) : filteredApplicants.length === 0 ? (
            <div className="py-20 text-center text-slate-500">
              <Archive className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <span className="text-sm">No applicants found matching the search.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/70 border-b border-slate-850 text-slate-400 font-semibold text-xs tracking-wider uppercase">
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Upload Timestamp</th>
                    <th className="py-4 px-6">Submitted File</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 text-sm text-slate-300">
                  {filteredApplicants.map((app) => (
                    <tr key={app.uid} className="hover:bg-slate-900/20 transition-colors duration-150">
                      <td className="py-4.5 px-6 font-medium text-slate-200">{app.email}</td>
                      <td className="py-4.5 px-6 text-slate-400">
                        {app.uploadedAt?.toDate
                          ? app.uploadedAt.toDate().toLocaleString()
                          : new Date(app.uploadedAt).toLocaleString()}
                      </td>
                      <td className="py-4.5 px-6 max-w-[200px] truncate" title={app.fileName}>
                        <span className="inline-flex items-center gap-1.5 text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 text-xs">
                          <ExternalLink className="h-3.5 w-3.5 text-indigo-400" />
                          {app.fileName}
                        </span>
                      </td>
                      <td className="py-4.5 px-6 text-right">
                        {/* Individual Download Action */}
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-slate-700 hover:border-indigo-500 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer shadow-sm"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>View PDF</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
