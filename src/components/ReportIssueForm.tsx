import React, { useState } from 'react';
import { CivicCategory, CivicSeverity } from '../types';
import { X, Upload, MapPin, Send, AlertCircle, Sparkles, Compass, Image as ImageIcon, Loader2 } from 'lucide-react';

interface ReportIssueFormProps {
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description: string;
    category: CivicCategory;
    severity: CivicSeverity;
    latitude: number;
    longitude: number;
    imageUrl: string;
    reporterName: string;
  }) => void;
  reportedLat?: number;
  reportedLng?: number;
  onActivateMapPick: () => void;
  isPickingLocation: boolean;
  onSetLocation?: (lat: number, lng: number) => void;
}

// Preset visual complaint mock images mapped to categories to make testing incredibly fun and beautiful
const CATEGORY_PRESETS: Record<CivicCategory, { name: string; url: string }> = {
  "Roads & Pavement": {
    name: 'Pothole & Pavement',
    url: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80'
  },
  "Water & Sanitation": {
    name: 'Gushing Main Rupture',
    url: 'https://images.unsplash.com/photo-1542044896530-05d85be9b11a?auto=format&fit=crop&w=600&q=80'
  },
  "Power & Light": {
    name: 'Outed Streetlight Block',
    url: 'https://images.unsplash.com/photo-1509143142926-896848f5adeb?auto=format&fit=crop&w=600&q=80'
  },
  "Environment": {
    name: 'Garbage & Litter Heap',
    url: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80'
  },
  "Infrastructure": {
    name: 'Damaged Safety Fence',
    url: 'https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=600&q=80'
  },
  "Other": {
    name: 'General Public Report',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80'
  }
};

export default function ReportIssueForm({
  onClose,
  onSubmit,
  reportedLat,
  reportedLng,
  onActivateMapPick,
  isPickingLocation,
  onSetLocation,
}: ReportIssueFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CivicCategory>("Infrastructure");
  const [severity, setSeverity] = useState<CivicSeverity>("Medium");
  const [imageUrl, setImageUrl] = useState(CATEGORY_PRESETS["Infrastructure"].url);
  const [reporterName, setReporterName] = useState("");
  const [errorText, setErrorText] = useState("");
  const [isAcquiringGps, setIsAcquiringGps] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pastedUrl, setPastedUrl] = useState("");
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

  const triggerImageAnalysis = async (imgDataUrlOrUrl: string) => {
    setIsAnalyzingImage(true);
    setErrorText("");
    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image: imgDataUrlOrUrl, category }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.title) setTitle(data.title);
        if (data.description) setDescription(data.description);
        if (data.category) setCategory(data.category as CivicCategory);
        if (data.severity) setSeverity(data.severity as CivicSeverity);
      } else {
        const errData = await response.json().catch(() => ({}));
        console.warn("AI analysis failed, using default values:", errData.error);
      }
    } catch (e) {
      console.warn("AI image analysis request failed:", e);
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleCategoryChange = (newCat: CivicCategory) => {
    setCategory(newCat);
    if (!attachedFile && !pastedUrl) {
      const defaultUrl = CATEGORY_PRESETS[newCat].url;
      setImageUrl(defaultUrl);
      triggerImageAnalysis(defaultUrl);
    }
  };

  const handleUrlAnalyze = () => {
    if (!pastedUrl.trim()) return;
    setImageUrl(pastedUrl.trim());
    setAttachedFile(null); // Clear uploaded file if link is used
    triggerImageAnalysis(pastedUrl.trim());
  };

  const handleRemovePastedUrl = () => {
    setPastedUrl("");
    setImageUrl(CATEGORY_PRESETS[category].url);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorText("Please upload an image file (PNG, JPG, WEBP, etc.)");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setImageUrl(dataUrl);
      setAttachedFile(file);
      setPastedUrl(""); // Clear pasted link if file is used
      setErrorText("");
      triggerImageAnalysis(dataUrl);
    };
    reader.onerror = () => {
      setErrorText("Failed to read the image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleRemoveAttachedFile = () => {
    setAttachedFile(null);
    setImageUrl(CATEGORY_PRESETS[category].url);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorText("A detailed description of the community problem is required.");
      return;
    }
    if (!reportedLat || !reportedLng) {
      setErrorText("Geographical location is required. Please activate 'Position coordinate pin' and tap on the map grid.");
      return;
    }

    onSubmit({
      title: title.trim() || `Reported ${category}`,
      description: description.trim(),
      category,
      severity,
      latitude: reportedLat,
      longitude: reportedLng,
      imageUrl,
      reporterName: reporterName.trim() || 'Anonymous Resident',
    });
  };

  return (
    <div id="civic-report-wizard-container" className="bg-white border border-slate-200/85 rounded-2xl overflow-hidden flex flex-col h-full shadow-md text-left font-sans">
      {/* Header Container */}
      <div className="p-4 bg-slate-50 border-b border-slate-200/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1 px-2.5 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold font-mono uppercase tracking-wider animate-pulse">
            Wizard
          </div>
          <h3 className="font-semibold text-sm text-slate-800 tracking-wide font-display">File Community Report</h3>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 text-xs font-sans">
        {errorText && (
          <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="leading-snug font-medium">{errorText}</p>
          </div>
        )}

        {/* Informative Tip */}
        <div className="p-3.5 bg-indigo-50/50 border border-indigo-100/60 rounded-xl text-indigo-700 leading-relaxed flex gap-2">
          <Sparkles className="w-4.5 h-4.5 text-indigo-500 shrink-0" />
          <span className="font-medium">Our <strong className="text-indigo-800">AI Router Agent</strong> analyzes your ticket details at backend submission to augment categorization and formulate customized works steps!</span>
        </div>

        {/* Step 1: Image Attachment (Multimodal input) */}
        <div className="space-y-3 pt-1 border-b border-slate-100 pb-4">
          <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide flex items-center gap-1.5 font-display">
            <ImageIcon className="w-4 h-4 text-indigo-500" />
            Step 1: Attach Photo or Use Category Preset
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Active Category Placeholder Display */}
            <div className="border border-slate-200/85 rounded-xl p-3 bg-slate-50/50 flex flex-col justify-between">
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wide block">Active Visual Preset</span>
                <p className="text-xs font-bold text-slate-700 mt-0.5 truncate">{CATEGORY_PRESETS[category].name}</p>
                <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                  This image is used automatically if you do not attach a custom photo.
                </p>
              </div>
              
              <div className="relative h-20 w-full mt-2.5 rounded-lg overflow-hidden border border-slate-200">
                <img
                  src={CATEGORY_PRESETS[category].url}
                  className="w-full h-full object-cover"
                  alt={CATEGORY_PRESETS[category].name}
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-slate-900/10" />
                {!attachedFile && !pastedUrl && (
                  <span className="absolute bottom-1.5 right-1.5 bg-indigo-600 text-white font-bold text-[8px] uppercase tracking-wide px-1.5 py-0.5 rounded">
                    Active Default
                  </span>
                )}
              </div>
            </div>

            {/* Custom File Attachment */}
            <div className="flex flex-col justify-between">
              <input
                id="issue-image-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              
              {attachedFile ? (
                <div className="border border-indigo-200 bg-indigo-50/10 p-3 rounded-xl flex flex-col justify-between h-full">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-indigo-500 tracking-wide block">Attached custom image</span>
                    <p className="text-xs font-bold text-slate-700 mt-0.5 truncate">{attachedFile.name}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Size: {(attachedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-3.5">
                    <div className="h-10 w-10 rounded-lg overflow-hidden border border-indigo-100 flex-shrink-0">
                      <img
                        src={imageUrl}
                        className="w-full h-full object-cover"
                        alt="Custom upload preview"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveAttachedFile}
                      className="flex-1 py-1 px-2.5 text-center text-[10px] text-red-600 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100/80 rounded-lg border border-red-100 transition cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              ) : pastedUrl ? (
                <div className="border border-indigo-200 bg-indigo-50/10 p-3 rounded-xl flex flex-col justify-between h-full">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-indigo-500 tracking-wide block">Pasted Custom URL</span>
                    <p className="text-xs font-bold text-slate-700 mt-0.5 truncate">{pastedUrl}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Custom link provided as issue visual.
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-3.5">
                    <div className="h-10 w-10 rounded-lg overflow-hidden border border-indigo-100 flex-shrink-0">
                      <img
                        src={imageUrl}
                        className="w-full h-full object-cover"
                        alt="Custom url preview"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePastedUrl}
                      className="flex-1 py-1 px-2.5 text-center text-[10px] text-red-600 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100/80 rounded-lg border border-red-100 transition cursor-pointer"
                    >
                      Remove Link
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="issue-image-upload"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed p-4 rounded-xl cursor-pointer transition min-h-[100px] ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-50/20 text-indigo-600'
                      : 'border-slate-300 hover:border-indigo-500 bg-slate-50/50 hover:bg-indigo-50/5 text-slate-500'
                  }`}
                >
                  <Upload className={`w-5 h-5 mb-1 transition-transform ${isDragging ? 'scale-110 text-indigo-500' : 'text-slate-400'}`} />
                  <span className="text-[10px] font-bold text-slate-600 text-center">
                    {isDragging ? 'Drop Image Here!' : 'Attach Custom Photo'}
                  </span>
                  <span className="text-[8px] text-slate-400 mt-0.5 text-center">
                    Drag & drop or click to browse
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Pasting Image URL Option */}
          {!attachedFile && !pastedUrl && (
            <div className="flex items-center gap-2 mt-2">
              <input
                type="text"
                placeholder="Or paste direct image URL (e.g. from Imgur, Unsplash)..."
                value={pastedUrl}
                onChange={(e) => setPastedUrl(e.target.value)}
                className="flex-1 text-[11px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
              />
              <button
                type="button"
                onClick={handleUrlAnalyze}
                disabled={!pastedUrl.trim() || isAnalyzingImage}
                className="py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 font-bold rounded-lg text-[10px] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Analyze
              </button>
            </div>
          )}

          {/* AI Image Analysis Progress Indicator */}
          {isAnalyzingImage && (
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center gap-3 animate-pulse">
              <Loader2 className="w-5 h-5 text-indigo-600 animate-spin shrink-0" />
              <div>
                <p className="font-bold text-indigo-900 text-[11px]">Gemini Multimodal Analysis in progress...</p>
                <p className="text-[10px] text-indigo-700 mt-0.5">Scanning photo, classifying category, assessing severity, and preparing default action steps...</p>
              </div>
            </div>
          )}
        </div>

        {/* Reporter Identity */}
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">Your Name (Optional)</label>
          <input
            type="text"
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            placeholder="Sarah Jenkins / Alderman Hill"
            className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Issue Title */}
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">Issue Title (Optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Deep main road sinkhole or broken light node"
            className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Issue Category Preset */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">Category Preset</label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as CivicCategory)}
              className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 transition"
            >
              <option value="Roads & Pavement">Roads & Pavement</option>
              <option value="Water & Sanitation">Water & Sanitation</option>
              <option value="Power & Light">Power & Light</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Environment">Environment</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Issue User-Severity estimate */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">Claimed Urgency</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as CivicSeverity)}
              className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-indigo-500 transition"
            >
              <option value="Low">Low (No safety risk)</option>
              <option value="Medium">Medium (Nuisance issue)</option>
              <option value="High">High (Potential safety risk)</option>
              <option value="Critical">Critical (Immediate danger)</option>
            </select>
          </div>
        </div>

        {/* Map Geographical Tagging Selector */}
        <div className="space-y-2 border-t border-b border-slate-100 py-3">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-red-500" />
              Pin Coordinates Location
            </label>
            
            {reportedLat && reportedLng ? (
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                Pinned: {reportedLat.toFixed(4)}, {reportedLng.toFixed(4)}
              </span>
            ) : (
              <span className="text-[10px] text-red-500 font-semibold">Not set</span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={onActivateMapPick}
              className={`flex-1 py-2 px-3 flex justify-center items-center gap-1.5 rounded-xl text-xs font-bold border transition ${
                isPickingLocation
                  ? 'bg-amber-500 border-amber-400 text-white animate-pulse'
                  : 'bg-indigo-50 hover:bg-indigo-100 border-indigo-100 text-indigo-700'
              }`}
            >
              {isPickingLocation ? 'TAP ON THE MAP...' : 'ACTIVATE TARGET PIN'}
            </button>

            {onSetLocation && (
              <button
                type="button"
                onClick={() => {
                  if (navigator.geolocation) {
                    setIsAcquiringGps(true);
                    navigator.geolocation.getCurrentPosition(
                      (position) => {
                        setIsAcquiringGps(false);
                        onSetLocation(position.coords.latitude, position.coords.longitude);
                      },
                      (error) => {
                        setIsAcquiringGps(false);
                        alert("Could not access device GPS coordinates. Please check your browser's location permissions.");
                      },
                      { enableHighAccuracy: true, timeout: 8000 }
                    );
                  } else {
                    alert("Geolocation is not supported by your browser.");
                  }
                }}
                disabled={isAcquiringGps}
                className={`flex-1 py-2 px-3 flex justify-center items-center gap-1.5 rounded-xl text-xs font-bold border transition ${
                  isAcquiringGps
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed animate-pulse'
                    : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-100 text-emerald-700'
                }`}
              >
                <Compass className={`w-3.5 h-3.5 text-emerald-500 ${isAcquiringGps ? 'animate-spin' : ''}`} />
                {isAcquiringGps ? 'ACQUIRING GPS...' : 'USE DEVICE GPS'}
              </button>
            )}
          </div>
        </div>

        {/* Detailed Complaint description area */}
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">Detailed Complaint Description *</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            required
            placeholder="Supply explicit location signs, surrounding hazards, size, and approximate hours/days broken. e.g. Water is bubbling out of standard stone bricks on Main Street near Starbucks, creating massive algae patches..."
            className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition resize-none leading-relaxed"
          />
        </div>

        {/* Action Trigger Submit */}
        <button
          type="submit"
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition duration-200 mt-2 hover:scale-[1.01] flex items-center justify-center gap-1.5 flex-none cursor-pointer shadow-sm shadow-indigo-100"
        >
          <Send className="w-4 h-4" />
          COMPILE & SUBMIT AI REPORT
        </button>
      </form>
    </div>
  );
}
