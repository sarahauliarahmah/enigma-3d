import { PART_SPECS, getPartText, type PartId } from '../../i18n/educationData';
import { useT } from '../../i18n/strings';
import { useEnigma } from '../../store/useEnigma';
import { Panel } from './Panel';

const ALL_PARTS = Object.keys(PART_SPECS) as PartId[];

export function InspectPanel() {
  const t = useT();
  const lang = useEnigma((s) => s.lang);
  const inspected = useEnigma((s) => s.inspectedPart) ?? 'rotor';
  const inspectPart = useEnigma((s) => s.inspectPart);

  const spec = getPartText(inspected, lang);

  return (
    <Panel id="panel-inspect" title={t('inspectTitle')} subtitle={t('inspectSub')} defaultOpen={true} className="max-h-full">
      {/* Blueprint index chips */}
      <div className="mb-3 flex flex-wrap gap-1">
        {ALL_PARTS.map((id) => {
          const item = PART_SPECS[id];
          const active = inspected === id;
          return (
            <button
              key={id}
              id={`inspect-${id}`}
              onClick={() => inspectPart(id, true)}
              className={`cursor-pointer rounded-md border px-2 py-1 text-[10px] transition-all ${
                active
                  ? 'border-brass bg-brass/20 text-[#f5ebd0]'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.title[lang].split(' ')[0]}
            </button>
          );
        })}
      </div>

      {/* Selected Component Engineering Spec Card */}
      <div className="space-y-2.5 rounded-xl border border-brass/35 bg-black/40 p-3.5">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-brass">{spec.german}</div>
          <h3 className="mt-0.5 font-[family-name:var(--font-cond)] text-[17px] font-semibold text-[#f3e9cd]">
            {spec.title}
          </h3>
        </div>

        <div className="rounded-lg bg-white/5 px-2.5 py-2 text-[11px]">
          <div className="hud-label mb-0.5">{t('inspectMaterial')}</div>
          <div className="text-slate-200">{spec.material}</div>
        </div>

        <div className="rounded-lg bg-white/5 px-2.5 py-2 text-[11px]">
          <div className="hud-label mb-0.5">{t('inspectFunction')}</div>
          <div className="text-radar">{spec.role}</div>
        </div>

        <p className="text-[11.5px] leading-relaxed text-slate-300">{spec.detail}</p>
      </div>
    </Panel>
  );
}
