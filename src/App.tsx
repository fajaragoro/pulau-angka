import { useEffect, useMemo, useState } from 'react';
import type { ProgramId } from './core/types';
import { entitlements } from './core/backup';
import { type Summary, applySession, programAllowed, toView } from './core/progress';
import { PROGRAM_IDS } from './core/programs';
import { type BonusMode, type SessionAnswer, type SessionPlan, buildBonusPlan, buildReplayPlan } from './core/session';
import { todayStr } from './core/util';
import { ACCESS } from './config';
import { requestPersist } from './storage/db';
import { CodeEntry, Profiles } from './ui/Access';
import { type DemoKid, DemoResult, DemoSession, Home, Secret, demoProg } from './ui/Demo';
import { Certificate, ParentArea, Privacy, ReportView } from './ui/Parent';
import { BonusMenu, BonusSession, DailySession, ProfileHome, SummaryView } from './ui/Play';
import { DayReview } from './ui/Journey';
import { Kantin } from './ui/Kantin';
import { ParentGate } from './ui/parts';
import { flags, useStore } from './ui/store';

type Route =
  | { n: 'home' | 'secret' | 'demo' | 'code' | 'profiles' | 'phome' | 'session' | 'bonus' | 'cert' | 'parent' | 'kantin' }
  | { n: 'demoResult'; answers: SessionAnswer[] }
  | { n: 'summary'; s: Summary }
  | { n: 'bonusRun'; plan: SessionPlan }
  | { n: 'replay'; plan: SessionPlan }
  | { n: 'day'; day: number }
  | { n: 'report'; from: 'phome' | 'parent' | 'cert'; program?: ProgramId }
  | { n: 'privacy'; back: Route };

/** Link khusus demo program, mis. /?program=bagi (untuk iklan & landing page Pembagian). */
function urlProgram(): ProgramId | undefined {
  try {
    return new URLSearchParams(window.location.search).get('program') === 'bagi' ? 'bagi' : undefined;
  } catch {
    return undefined;
  }
}

function loadKid(): DemoKid | null {
  try {
    const raw = flags.get('demo_kid');
    return raw ? (JSON.parse(raw) as DemoKid) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const { account, update, updateProfile } = useStore();
  const owned = useMemo(() => entitlements(account, ACCESS), [account]);
  const hasAccess = owned.length > 0;
  const [demoProgram] = useState(urlProgram);
  const [route, setRoute] = useState<Route>({ n: hasAccess ? 'profiles' : 'home' });
  const [kid, setKid] = useState<DemoKid | null>(() => {
    const k = loadKid();
    // Demo dari link khusus program: data demo program lain tidak dipakai ulang.
    return k && (k.program ?? undefined) === demoProgram ? k : null;
  });
  const [pid, setPid] = useState<string | null>(null);
  const [gate, setGate] = useState<Route | null>(null);
  const stored = account.profiles.find((p) => p.id === pid) ?? null;
  // Tampilan profil untuk program yang sedang aktif (hanya program yang kodenya sudah dimasukkan).
  const activeProgram: ProgramId | null = stored ? (owned.includes(stored.program) ? stored.program : (PROGRAM_IDS.find((id) => programAllowed(stored, id, owned)) ?? null)) : null;
  const profile = useMemo(() => (stored && activeProgram ? toView(stored, activeProgram) : null), [stored, activeProgram]);
  // Pemilih program di beranda anak hanya muncul jika Pembagian terbuka (tampilan pembeli lama tidak berubah).
  const allowed = stored ? PROGRAM_IDS.filter((id) => programAllowed(stored, id, owned)) : [];
  const programs = allowed.includes('bagi') ? allowed : [];
  const switchProgram = (id: ProgramId) => stored && update((a) => ({ ...a, profiles: a.profiles.map((sp) => (sp.id === stored.id ? { ...sp, program: id } : sp)) }));

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    if (hasAccess) requestPersist();
  }, [hasAccess]);

  const go = (n: Exclude<Route['n'], 'demoResult' | 'summary' | 'bonusRun' | 'replay' | 'day' | 'report' | 'privacy'>) => setRoute({ n });
  const toCode = () => go(hasAccess ? 'profiles' : 'code');
  const afterParent = (): Route => ({ n: profile ? 'phome' : 'profiles' });

  const finishSession = (plan: SessionPlan, answers: SessionAnswer[]) => {
    if (!profile) return;
    const { profile: next, summary } = applySession(profile, plan, answers, todayStr());
    updateProfile(profile.id, () => next);
    setRoute({ n: 'summary', s: summary });
  };
  const startBonus = (m: BonusMode) => {
    const plan = profile && buildBonusPlan(profile, m);
    if (plan) setRoute({ n: 'bonusRun', plan });
  };

  const startReplay = () => {
    const plan = profile && buildReplayPlan(profile, todayStr());
    if (plan) setRoute({ n: 'replay', plan });
  };

  let screen;
  switch (route.n) {
    case 'home':
      screen = (
        <Home
          initial={kid}
          program={demoProgram}
          onCode={toCode}
          onPrivacy={() => setRoute({ n: 'privacy', back: route })}
          onStart={(k) => {
            setKid(k);
            flags.set('demo_kid', JSON.stringify(k));
            go('secret');
          }}
        />
      );
      break;
    case 'secret':
      screen = <Secret name={kid?.name ?? ''} prog={demoProg(kid)} onDone={() => go('demo')} />;
      break;
    case 'demo':
      screen = <DemoSession kid={kid!} onQuit={() => go('home')} onFinish={(answers) => setRoute({ n: 'demoResult', answers })} />;
      break;
    case 'demoResult':
      screen = <DemoResult kid={kid!} answers={route.answers} onCode={toCode} onReplay={() => go('demo')} />;
      break;
    case 'code':
      screen = <CodeEntry onOk={() => go('profiles')} onBack={() => go('home')} />;
      break;
    case 'profiles':
      screen = (
        <Profiles
          hint={kid}
          onParent={() => setGate({ n: 'parent' })}
          onPick={(id) => {
            setPid(id);
            go('phome');
          }}
        />
      );
      break;
    default:
      screen = null;
  }

  if (route.n === 'privacy') {
    screen = <Privacy onBack={() => setRoute(route.back)} />;
  } else if (route.n === 'parent') {
    screen = (
      <ParentArea
        onBack={() => setRoute(afterParent())}
        onPrivacy={() => setRoute({ n: 'privacy', back: route })}
        onReport={(id, program) => {
          setPid(id);
          setRoute({ n: 'report', from: 'parent', program });
        }}
      />
    );
  }

  if (!screen) {
    if (!hasAccess || !profile) {
      screen = <Profiles hint={kid} onParent={() => setGate({ n: 'parent' })} onPick={(id) => { setPid(id); go('phome'); }} />;
    } else {
      switch (route.n) {
        case 'phome':
          screen = <ProfileHome p={profile} programs={programs} onProgram={switchProgram} onPlay={() => go('session')} onBonus={() => go('bonus')} onReport={() => setRoute({ n: 'report', from: 'phome' })} onCert={() => go('cert')} onReplay={startReplay} onKantin={() => go('kantin')} onDay={(day) => setRoute({ n: 'day', day })} onNextProgram={stored && profile.program === 'tambah' && programAllowed(stored, 'kali', owned) ? () => switchProgram('kali') : undefined} onSwitch={() => go('profiles')} onParent={() => setGate({ n: 'parent' })} />;
          break;
        case 'session':
          screen = <DailySession key={profile.progress.sessionsDone} p={profile} onFinish={finishSession} onQuit={() => go('phome')} />;
          break;
        case 'summary':
          screen = <SummaryView p={profile} s={route.s} onHome={() => go('phome')} onBonus={() => go('bonus')} onCert={() => go('cert')} onReplay={startReplay} onKantin={() => go('kantin')} onNext={() => go('session')} />;
          break;
        case 'replay':
          screen = <DailySession key="replay" p={profile} replay={route.plan} onFinish={finishSession} onQuit={() => go('phome')} />;
          break;
        case 'day':
          screen = <DayReview p={profile} day={route.day} onBack={() => go('phome')} />;
          break;
        case 'kantin':
          screen = <Kantin p={profile} onBack={() => go('phome')} />;
          break;
        case 'bonus':
          screen = <BonusMenu p={profile} onPick={startBonus} onBack={() => go('phome')} />;
          break;
        case 'bonusRun':
          screen = <BonusSession plan={route.plan} onFinish={(a) => finishSession(route.plan, a)} onQuit={() => go('bonus')} />;
          break;
        case 'report':
          screen = <ReportView p={route.program && stored ? toView(stored, route.program) : profile} onBack={() => go(route.from)} />;
          break;
        case 'cert':
          screen = <Certificate p={profile} onBack={() => go('phome')} onReport={() => setRoute({ n: 'report', from: 'cert' })} />;
          break;
      }
    }
  }

  return (
    <>
      {screen}
      {gate && (
        <ParentGate
          reason="Area ini berisi pengaturan dan data latihan."
          onCancel={() => setGate(null)}
          onPass={() => {
            setRoute(gate);
            setGate(null);
          }}
        />
      )}
    </>
  );
}
