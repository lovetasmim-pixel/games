import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CheckSquare,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  RotateCcw,
  Ruler,
  Square,
} from 'lucide-react';
import {
  BD_DOC_CHECKLISTS,
  BD_GRADE_OPTIONS,
  LAND_UNITS,
  MFS_PROVIDERS,
  calculateBdBoardGpa,
  calculateMfsCashOut,
  convertBdLandArea,
  getChecklistProgress,
  type LandUnit,
  type MfsProviderId,
} from '../lib/bdTools';

type ToolTab = 'mfs' | 'land' | 'docs' | 'gpa';

const CHECKLIST_STORAGE_KEY = 'gamevault_bd_doc_checklist_v1';

function loadCheckedDocs(): string[] {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function BdUtilityTools() {
  const [activeTab, setActiveTab] = useState<ToolTab>('mfs');

  // MFS Calculator state
  const [mfsAmountInput, setMfsAmountInput] = useState('5000');
  const [mfsProvider, setMfsProvider] = useState<MfsProviderId>('bkash_app');

  // Land Converter state
  const [landValueInput, setLandValueInput] = useState('5');
  const [landUnit, setLandUnit] = useState<LandUnit>('decimal');

  // Document checklist state
  const [activeDocGroupId, setActiveDocGroupId] = useState(BD_DOC_CHECKLISTS[0].id);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadCheckedDocs());

  // Board GPA state (6 compulsory + 1 optional 4th subject)
  const [compulsoryGrades, setCompulsoryGrades] = useState<number[]>([5, 5, 4, 5, 5, 4]);
  const [optionalGrade, setOptionalGrade] = useState<number | null>(5);

  const gpaResult = useMemo(
    () => calculateBdBoardGpa(compulsoryGrades, optionalGrade),
    [compulsoryGrades, optionalGrade],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage errors
    }
  }, [checkedIds]);

  const mfsResult = useMemo(
    () => calculateMfsCashOut(Number(mfsAmountInput), mfsProvider),
    [mfsAmountInput, mfsProvider],
  );

  const landResult = useMemo(
    () => convertBdLandArea(Number(landValueInput), landUnit),
    [landValueInput, landUnit],
  );

  const currentDocGroup = useMemo(
    () => BD_DOC_CHECKLISTS.find((g) => g.id === activeDocGroupId) || BD_DOC_CHECKLISTS[0],
    [activeDocGroupId],
  );

  const docProgress = useMemo(
    () => getChecklistProgress(checkedIds, currentDocGroup.items),
    [checkedIds, currentDocGroup],
  );

  const toggleDocItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const resetCurrentGroup = () => {
    const groupIds = new Set(currentDocGroup.items.map((i) => i.id));
    setCheckedIds((prev) => prev.filter((id) => !groupIds.has(id)));
  };

  return (
    <section
      className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/50 via-white to-sky-50/50 p-4 sm:p-5 space-y-4"
      aria-labelledby="bd-daily-tools-heading"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-emerald-100 pb-3.5">
        <div>
          <h3
            id="bd-daily-tools-heading"
            className="font-display text-base sm:text-lg font-black text-slate-900"
          >
            প্রয়োজনীয় দৈনন্দিন বাংলা টুলস
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            বিকাশ/নগদ ক্যাশ-আউট ফি হিসাব, জমির মাপ কনভার্টার এবং সরকারি আবেদনের কাগজপত্র চেকলিস্ট।
          </p>
        </div>

        <div
          role="tablist"
          aria-label="দৈনন্দিন বাংলা টুলস"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mfs'}
            onClick={() => setActiveTab('mfs')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
              activeTab === 'mfs'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            বিকাশ/নগদ ফি
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'land'}
            onClick={() => setActiveTab('land')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
              activeTab === 'land'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            জমির মাপ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'docs'}
            onClick={() => setActiveTab('docs')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
              activeTab === 'docs'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            কাগজপত্র চেকলিস্ট
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gpa'}
            onClick={() => setActiveTab('gpa')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
              activeTab === 'gpa'
                ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            SSC/HSC GPA হিসাব
          </button>
        </div>
      </div>

      {/* TAB 1: MFS Fee Calculator */}
      {activeTab === 'mfs' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="mfs-amount-input"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                টাকার পরিমাণ (৳)
              </label>
              <input
                id="mfs-amount-input"
                type="number"
                min="0"
                step="100"
                value={mfsAmountInput}
                onChange={(e) => setMfsAmountInput(e.target.value)}
                placeholder="যেমন: 5000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {['1000', '5000', '10000', '20000'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMfsAmountInput(preset)}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] font-mono font-bold text-slate-700"
                  >
                    ৳{Number(preset).toLocaleString('bn-BD')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="mfs-provider-select"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                মোবাইল ব্যাংকিং মাধ্যম ও চার্জ হার
              </label>
              <select
                id="mfs-provider-select"
                value={mfsProvider}
                onChange={(e) => setMfsProvider(e.target.value as MfsProviderId)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                {MFS_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.ratePercent}% ({p.note})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-2">
                প্রতি ১,০০০ টাকায় চার্জ: <strong className="text-slate-800">{mfsResult.feePerThousand.toLocaleString('bn-BD')} টাকা</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-[11px] font-semibold text-slate-500">ক্যাশ-আউট চার্জ ({mfsResult.ratePercent}%)</div>
              <div className="mt-1 font-mono text-lg font-black text-rose-600 tabular-nums">
                ৳ {mfsResult.fee.toLocaleString('bn-BD', { maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-emerald-200 p-3">
              <div className="text-[11px] font-semibold text-slate-500">পুরো {mfsResult.amount.toLocaleString('bn-BD')}৳ পেতে মোট লাগবে</div>
              <div className="mt-1 font-mono text-lg font-black text-emerald-700 tabular-nums">
                ৳ {mfsResult.totalRequired.toLocaleString('bn-BD', { maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-[11px] font-semibold text-slate-500">চার্জ বাদে হাতে পাবেন</div>
              <div className="mt-1 font-mono text-lg font-black text-slate-900 tabular-nums">
                ৳ {mfsResult.netIfDeducted.toLocaleString('bn-BD', { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Land Area Converter */}
      {activeTab === 'land' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="land-value-input"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                জমির পরিমাণ
              </label>
              <input
                id="land-value-input"
                type="number"
                min="0"
                step="0.5"
                value={landValueInput}
                onChange={(e) => setLandValueInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div>
              <label
                htmlFor="land-unit-select"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                বর্তমান একক
              </label>
              <select
                id="land-unit-select"
                value={landUnit}
                onChange={(e) => setLandUnit(e.target.value as LandUnit)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                {LAND_UNITS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {LAND_UNITS.map((u) => (
              <div
                key={u.id}
                className={`rounded-xl border p-3 ${
                  landUnit === u.id
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-600 leading-tight">
                  {u.label}
                </div>
                <div className="mt-1 font-mono text-base font-black text-slate-900 tabular-nums">
                  {landResult[u.id].toLocaleString('bn-BD', { maximumFractionDigits: 3 })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Document Preparation Checklist */}
      {activeTab === 'docs' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {BD_DOC_CHECKLISTS.map((group) => {
              const active = group.id === currentDocGroup.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setActiveDocGroupId(group.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {group.title}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900">
                {currentDocGroup.title} — প্রস্তুতি সম্পন্ন: {docProgress.completed}/{docProgress.total} ({docProgress.percent}%)
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={currentDocGroup.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                >
                  পোর্টাল খুলুন
                  <ExternalLink className="w-3 h-3" />
                </a>
                {docProgress.completed > 0 && (
                  <button
                    type="button"
                    onClick={resetCurrentGroup}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    রিসেট
                  </button>
                )}
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${docProgress.percent}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentDocGroup.items.map((doc) => {
                const checked = checkedIds.includes(doc.id);
                return (
                  <button
                    key={doc.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleDocItem(doc.id)}
                    className={`flex items-start gap-2.5 text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                      checked
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                        : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-800'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className={checked ? 'line-through opacity-75' : ''}>{doc.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SSC/HSC Board GPA Calculator */}
      {activeTab === 'gpa' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {compulsoryGrades.map((pt, idx) => (
              <div key={idx}>
                <label
                  htmlFor={`gpa-comp-${idx}`}
                  className="block text-[11px] font-bold text-slate-700 mb-1"
                >
                  আবশ্যিক বিষয় {idx + 1}
                </label>
                <select
                  id={`gpa-comp-${idx}`}
                  value={pt}
                  onChange={(e) => {
                    const next = [...compulsoryGrades];
                    next[idx] = Number(e.target.value);
                    setCompulsoryGrades(next);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  {BD_GRADE_OPTIONS.map((g) => (
                    <option key={g.letter} value={g.point}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div>
              <label
                htmlFor="gpa-optional-subj"
                className="block text-[11px] font-bold text-emerald-800 mb-1"
              >
                ৪র্থ / ঐচ্ছিক বিষয় (২.০০ এর বেশি অংশ যোগ)
              </label>
              <select
                id="gpa-optional-subj"
                value={optionalGrade === null ? 'none' : String(optionalGrade)}
                onChange={(e) =>
                  setOptionalGrade(
                    e.target.value === 'none' ? null : Number(e.target.value),
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="none">৪র্থ বিষয় বাদ দিন</option>
                {BD_GRADE_OPTIONS.map((g) => (
                  <option key={g.letter} value={g.point}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-white border border-emerald-200 p-3">
              <div className="text-[11px] font-semibold text-slate-500">চূড়ান্ত ফলাফল (GPA)</div>
              <div className="mt-1 font-mono text-2xl font-black text-emerald-700 tabular-nums">
                {gpaResult.gpa.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-[11px] font-semibold text-slate-500">গ্রেড</div>
              <div className="mt-1 font-display text-xl font-black text-slate-900">
                {gpaResult.isGoldenAPlus
                  ? 'Golden A+'
                  : gpaResult.isFailed
                    ? 'F (অকৃতকার্য)'
                    : gpaResult.letterGrade}
              </div>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-3">
              <div className="text-[11px] font-semibold text-slate-500">৪র্থ বিষয় বোনাস পয়েন্ট</div>
              <div className="mt-1 font-mono text-xl font-black text-sky-700 tabular-nums">
                +{gpaResult.optionalBonus.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
