/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef } from "react";
import { Upload, ChevronRight, Activity, FileText, AlertTriangle, CheckCircle2, AlertCircle, Clock, Search, Beaker, FileSearch, Download } from "lucide-react";
import { generateComplianceReport, FilePart, ComplianceReport, ThresholdTrigger } from "./services/geminiService";
import { fileToGenerativePart } from "./lib/fileUtils";
import { exportToPDF, exportToWord } from "./lib/exportUtils";
import { cn } from "./lib/utils";

const ProfileRow = ({ label, value }: { label: string; value?: string }) => {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-1.5 border-b border-[#1A1A1D] pb-2 last:border-0 last:pb-0">
      <span className="text-[10px] uppercase font-bold tracking-wider text-[#8E9299]">{label}</span>
      <span className="text-xs font-medium text-white/90 leading-relaxed whitespace-pre-wrap">{value}</span>
    </div>
  );
};

export default function App() {
  const [report, setReport] = useState<ComplianceReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setIsLoading(true);
    setError(null);

    try {
      const filePart = await fileToGenerativePart(file);
      const generatedReport = await generateComplianceReport(
        [filePart],
        "Analyze the uploaded document to act as the Compliance Intelligence Engine. Extract entity profile, identify any threshold triggers (CSR, Tax Audit, etc.), list all specific compliance items with due dates (if available), determine risk levels, and output in the requested JSON schema."
      );
      setReport(generatedReport);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate report.");
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Completed":
        return <span className="px-2 py-0.5 rounded-full bg-emerald-900/50 text-emerald-400 text-[10px] uppercase font-bold border border-emerald-500/30">Completed</span>;
      case "Overdue":
        return <span className="px-2 py-0.5 rounded-full bg-red-900/50 text-red-400 text-[10px] uppercase font-bold border border-red-500/30">Overdue</span>;
      case "Due Soon":
        return <span className="px-2 py-0.5 rounded-full bg-amber-900/50 text-amber-400 text-[10px] uppercase font-bold border border-amber-500/30">Due Soon</span>;
      case "Pending":
        return <span className="px-2 py-0.5 rounded-full border border-[#2A2A2E] text-[#8E9299] text-[10px] uppercase font-bold">Pending</span>;
      case "Verify":
        return <span className="px-2 py-0.5 rounded-full bg-blue-900/50 text-blue-400 text-[10px] uppercase font-bold border border-blue-500/30">Verify</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full border border-[#2A2A2E] text-[#8E9299] text-[10px] uppercase font-bold">{status}</span>;
    }
  };

  const getRiskBorder = (level: string) => {
    switch(level) {
      case "Critical": return "border-red-900/30";
      case "Warning": return "border-amber-900/30";
      default: return "border-blue-900/30";
    }
  };

  const getRiskColorName = (level: string) => {
    switch(level) {
      case "Critical": return "text-red-400";
      case "Warning": return "text-amber-400";
      default: return "text-blue-400";
    }
  };

  return (
    <div className="bg-[#0A0A0C] text-[#E0E0E0] w-full min-h-screen overflow-hidden flex flex-col font-sans">
      {/* Header Navigation */}
      <header className="h-16 border-b border-[#2A2A2E] bg-[#121215] flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-gradient-to-br from-[#D4AF37] to-[#8A6D3B] rounded flex items-center justify-center text-black font-bold italic">
            C
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-[#F5F5F5]">
              ComplianceGPT <span className="text-[#D4AF37] font-normal">India</span>
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs font-medium text-white">{selectedFileName || "No Document Selected"}</p>
          </div>
          <div className="h-8 w-px bg-[#2A2A2E]"></div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload}
            className="hidden" 
            aria-label="Upload document"
          />
          {report && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => exportToPDF(report, selectedFileName || 'Document')}
                className="flex items-center gap-2 px-3 py-1.5 bg-[#2A2A2E] text-white text-xs font-bold rounded uppercase tracking-tighter hover:bg-[#3A3A3E] transition-colors"
                title="Export PDF"
              >
                <Download className="w-4 h-4 text-[#D4AF37]" /> PDF
              </button>
              <button
                onClick={() => exportToWord(report, selectedFileName || 'Document').catch(err => setError("Failed to export Word: " + err.message))}
                className="flex items-center gap-2 px-3 py-1.5 bg-[#2A2A2E] text-white text-xs font-bold rounded uppercase tracking-tighter hover:bg-[#3A3A3E] transition-colors"
                title="Export Word"
              >
                <Download className="w-4 h-4 text-blue-400" /> DOCX
              </button>
            </div>
          )}
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-1.5 bg-[#D4AF37] text-black text-xs font-bold rounded uppercase tracking-tighter hover:bg-[#F1C40F] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? <Activity className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {isLoading ? "Analyzing..." : "Upload Financials"}
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar: Profiling Metadata */}
        <aside className="w-80 border-r border-[#2A2A2E] bg-[#0E0E11] p-5 flex flex-col gap-6 overflow-y-auto shrink-0">
          <section>
            <h3 className="text-[11px] font-bold text-[#8E9299] uppercase tracking-widest mb-3 flex items-center gap-2">
              <FileSearch className="w-3.5 h-3.5" /> Entity Profile
            </h3>
            {report ? (
               <div className="flex flex-col gap-2 bg-[#121215] border border-[#1A1A1D] rounded-lg p-3">
                 <ProfileRow label="Type" value={report.entityProfile.type} />
                 <ProfileRow label="Industry" value={report.entityProfile.industry} />
                 <ProfileRow label="Listed" value={report.entityProfile.listedStatus} />
                 <ProfileRow label="Small Co." value={report.entityProfile.isSmallCo} />
                 <ProfileRow label="Turnover" value={report.entityProfile.turnover} />
                 <ProfileRow label="Net Worth" value={report.entityProfile.netWorth} />
                 <ProfileRow label="Borrowings" value={report.entityProfile.borrowings} />
                 <ProfileRow label="Foreign Exp." value={report.entityProfile.foreignExposure} />
                 <ProfileRow label="Employees" value={report.entityProfile.employeeCount} />
               </div>
            ) : (
              <div className="text-xs text-[#8E9299] p-3 border border-dashed border-[#2A2A2E] rounded text-center">
                Upload financials to generate profile
              </div>
            )}
           
          </section>
        </aside>

        {/* Main Tracker View */}
        <section className="flex-1 flex flex-col p-6 overflow-hidden overflow-y-auto">
          {/* Threshold Triggers Section */}
          <div className="mb-8 shrink-0">
            <h2 className="text-2xl font-serif italic text-white flex items-center gap-3 mb-4">
              <Beaker className="w-6 h-6 text-[#D4AF37]" />
              Applicable Threshold Triggers
            </h2>
            {report ? (
              Object.entries(
                report.triggers.reduce((acc, t) => {
                  acc[t.category || "Other"] = [...(acc[t.category || "Other"] || []), t];
                  return acc;
                }, {} as Record<string, ThresholdTrigger[]>)
              ).map(([category, categoryTriggers]) => (
                <div key={category} className="mb-6">
                  <h3 className="text-xs font-bold text-[#8E9299] uppercase tracking-widest mb-3 border-b border-[#2A2A2E] pb-2">
                    {category} Triggers
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categoryTriggers.map((trigger, idx) => (
                      <div key={idx} className="flex flex-col p-4 rounded-lg bg-[#121215] border border-[#2A2A2E] shadow-sm">
                        <div className="flex items-center gap-2 mb-2">
                           <div className={cn("w-2 h-2 rounded-full shrink-0", 
                              trigger.status === 'Active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 
                              trigger.status === 'Alert' ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] animate-pulse' : 
                              'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                            )}></div>
                          <span className="text-sm font-bold text-white uppercase tracking-wider">{trigger.name}</span>
                        </div>
                        {trigger.lawSection && (
                          <p className="text-[11px] text-[#A0A0A0] font-mono mb-2">{trigger.lawSection}</p>
                        )}
                        <div className="mt-auto space-y-1">
                          {trigger.triggerValue && (
                            <div className="flex justify-between items-center text-[11px]">
                               <span className="text-[#8E9299]">Trigger:</span>
                               <span className="text-white text-right max-w-[60%] truncate" title={trigger.triggerValue}>{trigger.triggerValue}</span>
                            </div>
                          )}
                           {trigger.actualValue && (
                            <div className="flex justify-between items-center text-[11px]">
                               <span className="text-[#8E9299]">Actual:</span>
                               <span className="text-[#D4AF37] font-semibold text-right max-w-[60%] truncate" title={trigger.actualValue}>{trigger.actualValue}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
                <div className="text-xs text-[#8E9299] p-4 border border-dashed border-[#2A2A2E] rounded text-center">
                  Awaiting document analysis to determine applicable thresholds...
                </div>
            )}
          </div>
          <div className="flex items-center justify-between mb-6 shrink-0">
            <div>
              <h2 className="text-2xl font-serif italic text-white flex items-center gap-3">
                <FileText className="w-6 h-6 text-[#D4AF37]" />
                Compliance Tracker Matrix
              </h2>
              {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
            </div>
          </div>

          <div className="flex-1 overflow-auto border border-[#2A2A2E] rounded-lg bg-[#121215]">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="sticky top-0 z-10 bg-[#1A1A1D]">
                <tr className="border-b border-[#2A2A2E] text-[#8E9299] uppercase text-[10px] tracking-widest">
                  <th className="py-3 px-4 font-bold">Compliance Item</th>
                  <th className="py-3 px-4 font-bold">Law & Section</th>
                  <th className="py-3 px-4 font-bold">Due Date</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Consequence</th>
                </tr>
              </thead>
              <tbody className="text-[#D1D1D1]">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#1A1A1D] animate-pulse">
                      <td className="py-4 px-4"><div className="h-4 bg-[#2A2A2E] rounded w-3/4"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-[#2A2A2E] rounded w-1/2"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-[#2A2A2E] rounded w-1/2"></div></td>
                      <td className="py-4 px-4"><div className="h-5 bg-[#2A2A2E] rounded-full w-20"></div></td>
                      <td className="py-4 px-4 flex justify-end"><div className="h-4 bg-[#2A2A2E] rounded w-1/2"></div></td>
                    </tr>
                  ))
                ) : report ? (
                  Object.entries(
                    report.matrix.reduce((acc, row) => {
                      acc[row.category || "Other"] = [...(acc[row.category || "Other"] || []), row];
                      return acc;
                    }, {} as Record<string, ComplianceMatrixItem[]>)
                  ).flatMap(([category, rows]) => [
                    <tr key={`header-${category}`} className="bg-[#1A1A1D]/50">
                      <td colSpan={5} className="py-2 px-4 text-xs font-bold text-[#D4AF37] uppercase tracking-widest border-b border-[#2A2A2E]">
                        {category} Compliance
                      </td>
                    </tr>,
                    ...rows.map((row, i) => (
                      <tr key={`${category}-${i}`} className="border-b border-[#1A1A1D] hover:bg-[#1A1A1D]/50 transition-colors">
                        <td className="py-4 px-4 font-medium text-white/90 align-top">{row.item}</td>
                        <td className="py-4 px-4 font-mono text-[11px] text-[#A0A0A0] align-top">{row.lawSection}</td>
                        <td className="py-4 px-4 align-top">
                          <span className={cn(row.status === 'Overdue' ? "text-red-400 font-bold" : "")}>
                            {row.dueDate}
                          </span>
                        </td>
                        <td className="py-4 px-4 align-top">
                          {getStatusBadge(row.status)}
                        </td>
                        <td className="py-4 px-4 text-right text-[10px] text-[#8E9299] align-top">{row.consequence}</td>
                      </tr>
                    ))
                  ])
                ) : (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#8E9299]">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-[#1A1A1D] flex items-center justify-center border border-[#2A2A2E]">
                          <Search className="w-6 h-6 text-[#8E9299]" />
                        </div>
                        <p className="text-sm">Upload financial statements or calendar to generate matrix.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-6 shrink-0 h-40 overflow-y-auto pr-2">
            <h3 className="text-[11px] font-bold text-[#8E9299] uppercase tracking-widest mb-3">Identified Risks & Actions</h3>
            {isLoading ? (
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 {[1,2,3].map(i => (
                    <div key={i} className="p-4 rounded-lg bg-[#1A1A1D] border border-[#2A2A2E] animate-pulse">
                      <div className="h-3 bg-[#2A2A2E] rounded w-1/3 mb-3"></div>
                      <div className="h-4 bg-[#2A2A2E] rounded w-full mb-1 border-[#2A2A2E]"></div>
                      <div className="h-4 bg-[#2A2A2E] rounded w-2/3 border-[#2A2A2E]"></div>
                    </div>
                 ))}
               </div>
            ) : report && report.risks && report.risks.length > 0 ? (
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {report.risks.map((risk, i) => (
                    <div key={i} className={cn("p-4 rounded-lg bg-[#1A1A1D] border", getRiskBorder(risk.level))}>
                      <p className={cn("text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-1.5", getRiskColorName(risk.level))}>
                        {risk.level === 'Critical' && <AlertTriangle className="w-3 h-3" />}
                        {risk.level === 'Warning' && <AlertCircle className="w-3 h-3" />}
                        {risk.level === 'Info' && <Clock className="w-3 h-3" />}
                        {risk.level} Flag
                      </p>
                      <p className="text-xs font-semibold text-white/90 leading-snug">{risk.title}</p>
                      {risk.description && <p className="text-[10px] text-[#8E9299] mt-1.5 leading-tight">{risk.description}</p>}
                    </div>
                  ))}
               </div>
            ) : (
                <div className="flex items-center justify-center p-8 bg-[#121215] border border-[#1A1A1D] rounded-lg">
                   <p className="text-xs text-[#8E9299] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" /> No risks identified yet.
                   </p>
                </div>
            )}
          </div>
        </section>
      </main>

      {/* Regulatory Ticker Bar */}
      <footer className="h-10 bg-[#121215] border-t border-[#2A2A2E] flex items-center px-8 justify-between shrink-0">
        <div className="flex items-center gap-3">
          <span className={cn("flex h-2 w-2 rounded-full", isLoading ? "bg-amber-500 animate-pulse" : "bg-emerald-500")}></span>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#8E9299]">
            {isLoading ? 'Engine Processing...' : 'Engine Active: Monitoring v2.4.0'}
          </span>
        </div>
        <div className="flex gap-6 overflow-hidden items-center whitespace-nowrap opacity-70">
          <span className="text-[10px] text-[#D4AF37] opacity-80 italic font-serif">
            ComplianceGPT-India Advisory
          </span>
        </div>
      </footer>
    </div>
  );
}
