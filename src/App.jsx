import { useEffect, useMemo, useState } from 'react';
import resourceData from './data/resources.json';

const SESSION_KEY = 'sejong-startup-mvp-state-v1';

const initialProfile = {
  name: '',
  applicantType: '청년',
  region: '세종',
  industry: 'AI·소프트웨어',
  stage: '예비창업',
  ideaTitle: '',
  ideaSummary: '',
  targetCustomer: '',
  customerProblem: '',
  solution: '',
  competitors: '',
  revenueModel: '',
};

const industries = [
  'AI·소프트웨어',
  '로봇·모빌리티',
  '전자·IoT',
  '콘텐츠·교육',
  '생활서비스',
  '환경·에너지',
  '소셜벤처',
  '제조·하드웨어',
];

const stages = ['아이디어', '예비창업', '초기창업'];
const applicantTypes = ['청년', '대학생', '일반', '여성'];

function loadSession() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

function saveSession(nextState) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextState));
  } catch {
    // 브라우저 정책상 세션 저장이 차단된 경우 React 메모리 상태만 사용합니다.
  }
}

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const icons = {
    sparkles: <><path d="m12 3-1.2 3.3L7.5 7.5l3.3 1.2L12 12l1.2-3.3 3.3-1.2-3.3-1.2L12 3Z"/><path d="m5 13-.8 2.2L2 16l2.2.8L5 19l.8-2.2L8 16l-2.2-.8L5 13Z"/><path d="m18 13-1 2.8-2.8 1 2.8 1L18 21l1-3.2 2.8-1-2.8-1L18 13Z"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    back: <><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></>,
    search: <><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15"/><path d="M15 6v15"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    alert: <><path d="M10.3 2.9 1.8 17a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 2.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></>,
    help: <><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 1 1 5.8 1c0 2-3 2-3 4"/><path d="M12 18h.01"/></>,
    logout: <><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M21 19V5a2 2 0 0 0-2-2h-6"/></>,
    download: <><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
    refresh: <><path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2M20 20v-5h-5"/></>,
    user: <><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></>,
    lock: <><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
  };

  return <svg {...common}>{icons[name]}</svg>;
}

function App() {
  const restored = useMemo(loadSession, []);
  const [isLoggedIn, setIsLoggedIn] = useState(restored?.isLoggedIn ?? false);
  const [email, setEmail] = useState(restored?.email ?? 'demo@startup.kr');
  const [profile, setProfile] = useState(restored?.profile ?? initialProfile);
  const [view, setView] = useState(restored?.view ?? 'home');
  const [diagnosis, setDiagnosis] = useState(restored?.diagnosis ?? null);
  const [plan, setPlan] = useState(restored?.plan ?? null);
  const [matching, setMatching] = useState(restored?.matching ?? null);

  useEffect(() => {
    saveSession({ isLoggedIn, email, profile, view, diagnosis, plan, matching });
  }, [isLoggedIn, email, profile, view, diagnosis, plan, matching]);

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsLoggedIn(false);
    setEmail('demo@startup.kr');
    setProfile(initialProfile);
    setView('home');
    setDiagnosis(null);
    setPlan(null);
    setMatching(null);
  };

  if (!isLoggedIn) {
    return (
      <Login
        email={email}
        setEmail={setEmail}
        onLogin={() => setIsLoggedIn(true)}
      />
    );
  }

  return (
    <div className="app-shell">
      <Header email={email} onHome={() => setView('home')} onLogout={logout} />
      <main className="main-content">
        {view === 'home' && (
          <Dashboard
            profile={profile}
            diagnosis={diagnosis}
            matching={matching}
            onStart={(nextView) => setView(nextView)}
          />
        )}
        {view === 'diagnosis' && (
          <DiagnosisFlow
            profile={profile}
            setProfile={setProfile}
            diagnosis={diagnosis}
            setDiagnosis={setDiagnosis}
            plan={plan}
            setPlan={setPlan}
            onBack={() => setView('home')}
          />
        )}
        {view === 'matching' && (
          <MatchingFlow
            profile={profile}
            setProfile={setProfile}
            matching={matching}
            setMatching={setMatching}
            onBack={() => setView('home')}
          />
        )}
      </main>
      <footer className="footer">
        <div><Icon name="shield" size={16} /> 입력 내용은 현재 브라우저 세션에서만 유지되며, 로그아웃하거나 세션이 종료되면 삭제됩니다.</div>
        <div>발표용 데모 · 실제 AI 및 공공 API 미연동</div>
      </footer>
    </div>
  );
}

function Login({ email, setEmail, onLogin }) {
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState('');

  const submit = () => {
    if (!email.trim() || !password.trim()) {
      setError('이메일과 비밀번호를 모두 입력해 주세요.');
      return;
    }
    if (!email.includes('@')) {
      setError('이메일 형식을 확인해 주세요.');
      return;
    }
    onLogin();
  };

  return (
    <div className="login-page">
      <div className="login-brand-panel">
        <div className="brand-mark"><Icon name="sparkles" size={28} /></div>
        <p className="eyebrow">SEJONG STARTUP NAVIGATOR</p>
        <h1>아이디어에서<br />사업화 준비까지</h1>
        <p className="login-lead">
          예비창업자의 아이디어를 진단하고, 조건에 맞는 지원 자원을 찾고,
          사업계획서 초안까지 연결하는 설명 가능한 창업 지원 플랫폼입니다.
        </p>
        <div className="login-features">
          <span><Icon name="check" size={16} /> 근거가 보이는 아이디어 진단</span>
          <span><Icon name="check" size={16} /> 조건 기반 지원사업·공간 매칭</span>
          <span><Icon name="check" size={16} /> 편집 가능한 사업계획서 초안</span>
        </div>
      </div>

      <div className="login-form-panel">
        <div className="login-card">
          <div className="login-card-heading">
            <span className="demo-chip">DEMO MVP</span>
            <h2>로그인</h2>
            <p>발표용 데모입니다. 이메일과 비밀번호를 입력하면 시작할 수 있습니다.</p>
          </div>

          <label className="field-label" htmlFor="email">이메일</label>
          <div className="input-with-icon">
            <Icon name="user" size={18} />
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && submit()}
              placeholder="name@example.com"
            />
          </div>

          <label className="field-label" htmlFor="password">비밀번호</label>
          <div className="input-with-icon">
            <Icon name="lock" size={18} />
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && submit()}
              placeholder="비밀번호 입력"
            />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button className="primary-button full" type="button" onClick={submit}>
            데모 시작하기 <Icon name="arrow" size={18} />
          </button>

          <div className="privacy-box">
            <Icon name="shield" size={18} />
            <div>
              <strong>세션 기반 임시 저장</strong>
              <span>입력 정보와 생성 결과는 서버로 전송되지 않습니다.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Header({ email, onHome, onLogout }) {
  return (
    <header className="topbar">
      <button className="brand-button" type="button" onClick={onHome}>
        <span className="brand-mark small"><Icon name="sparkles" size={20} /></span>
        <span>
          <strong>세종 스타트업 내비게이터</strong>
          <small>청년 예비창업 사업화 지원 플랫폼</small>
        </span>
      </button>
      <div className="header-actions">
        <span className="demo-chip">발표용 데모</span>
        <span className="account-label">{email}</span>
        <button className="ghost-button" type="button" onClick={onLogout}>
          <Icon name="logout" size={17} /> 로그아웃
        </button>
      </div>
    </header>
  );
}

function Dashboard({ profile, diagnosis, matching, onStart }) {
  const hasProfile = Boolean(profile.ideaTitle || profile.ideaSummary);
  return (
    <div className="page-wrap">
      <section className="hero-section">
        <div>
          <p className="eyebrow">EXPLAINABLE STARTUP SUPPORT</p>
          <h1>{profile.name ? `${profile.name}님의 ` : ''}창업 아이디어를<br />실행 가능한 계획으로 바꿔보세요.</h1>
          <p>
            막연한 칭찬 대신 검증이 필요한 부분을 짚고, 사용자 조건에 맞는 지원사업과 창업공간을
            추천 이유·제외 사유와 함께 보여줍니다.
          </p>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-one"></div>
          <div className="orbit orbit-two"></div>
          <div className="hero-center"><Icon name="sparkles" size={34} /></div>
          <span className="floating-label label-one">진단</span>
          <span className="floating-label label-two">매칭</span>
          <span className="floating-label label-three">계획서</span>
        </div>
      </section>

      <section className="progress-strip">
        <div><span>1</span><strong>아이디어 입력</strong></div>
        <i></i>
        <div><span>2</span><strong>근거 기반 분석</strong></div>
        <i></i>
        <div><span>3</span><strong>실행 결과 확인</strong></div>
      </section>

      <section className="service-grid">
        <article className="service-card diagnosis-card">
          <div className="service-icon"><Icon name="search" size={26} /></div>
          <div className="service-number">01</div>
          <h2>진단·기획</h2>
          <p>아이디어를 비판적으로 점검하고, 결과를 사업계획서 초안으로 연결합니다.</p>
          <ul>
            <li><Icon name="check" size={16} /> 시장성·경쟁·타깃·수익모델 점검</li>
            <li><Icon name="check" size={16} /> 충족·미충족·불명확 판정</li>
            <li><Icon name="check" size={16} /> 근거와 불확실성 표시</li>
          </ul>
          {diagnosis && <span className="completion-badge">진단 완료</span>}
          <button className="primary-button" type="button" onClick={() => onStart('diagnosis')}>
            {diagnosis ? '결과 다시 보기' : '진단 시작하기'} <Icon name="arrow" size={18} />
          </button>
        </article>

        <article className="service-card matching-card">
          <div className="service-icon"><Icon name="map" size={26} /></div>
          <div className="service-number">02</div>
          <h2>자원 매칭</h2>
          <p>지역·업종·창업 단계에 맞는 지원사업과 창업공간을 조건 기반으로 찾습니다.</p>
          <ul>
            <li><Icon name="check" size={16} /> 규칙 기반 1차 자격 필터</li>
            <li><Icon name="check" size={16} /> 추천 근거와 적합 조건 표시</li>
            <li><Icon name="check" size={16} /> 제외 항목의 탈락 사유 공개</li>
          </ul>
          {matching && <span className="completion-badge">매칭 완료</span>}
          <button className="secondary-button" type="button" onClick={() => onStart('matching')}>
            {matching ? '결과 다시 보기' : '매칭 시작하기'} <Icon name="arrow" size={18} />
          </button>
        </article>
      </section>

      <section className="notice-row">
        <div>
          <Icon name="shield" size={20} />
          <span><strong>입력 보호</strong> 현재 탭의 세션에만 임시 저장됩니다.</span>
        </div>
        <div>
          <Icon name="sparkles" size={20} />
          <span><strong>데모 로직</strong> 실제 AI 대신 규칙·템플릿 기반으로 동작합니다.</span>
        </div>
        <div>
          <Icon name="file" size={20} />
          <span><strong>교체 가능한 데이터</strong> JSON 파일만 수정하면 추천 자원을 바꿀 수 있습니다.</span>
        </div>
      </section>

      {hasProfile && (
        <section className="session-summary">
          <div>
            <span className="eyebrow">CURRENT SESSION</span>
            <h3>{profile.ideaTitle || '작성 중인 아이디어'}</h3>
            <p>{profile.industry} · {profile.stage} · {profile.applicantType}</p>
          </div>
          <div className="session-summary-actions">
            <button className="text-button" type="button" onClick={() => onStart('diagnosis')}>진단 이어가기</button>
            <button className="text-button" type="button" onClick={() => onStart('matching')}>매칭 이어가기</button>
          </div>
        </section>
      )}
    </div>
  );
}

function StepHeader({ current, title, description, onBack }) {
  return (
    <div className="flow-heading">
      <button className="back-button" type="button" onClick={onBack}>
        <Icon name="back" size={18} /> 홈으로
      </button>
      <div className="stepper" aria-label="진행 단계">
        {[1, 2, 3].map((step) => (
          <div key={step} className={`step ${step <= current ? 'active' : ''}`}>
            <span>{step < current ? <Icon name="check" size={14} /> : step}</span>
            <small>{step === 1 ? '정보 입력' : step === 2 ? '분석' : '결과'}</small>
          </div>
        ))}
      </div>
      <p className="eyebrow">STEP {current} / 3</p>
      <h1>{title}</h1>
      <p className="flow-description">{description}</p>
    </div>
  );
}

function DiagnosisFlow({ profile, setProfile, diagnosis, setDiagnosis, plan, setPlan, onBack }) {
  const [step, setStep] = useState(diagnosis ? 3 : 1);
  const [error, setError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const update = (field, value) => setProfile((prev) => ({ ...prev, [field]: value }));

  const fillSample = () => {
    setProfile((prev) => ({
      ...prev,
      name: '기업인턴십 8팀',
      applicantType: '대학생',
      region: '세종',
      industry: 'AI·소프트웨어',
      stage: '예비창업',
      ideaTitle: 'AI 기반 청년 예비창업 사업화 지원 플랫폼',
      ideaSummary: '예비창업자가 자신의 아이디어와 조건을 입력하면 시장성·경쟁·타깃을 체크리스트로 진단하고, 세종 지역 지원사업과 창업공간을 추천 이유와 함께 제공하는 웹 서비스입니다.',
      targetCustomer: '세종시에 거주하거나 재학 중인 청년·대학생 예비창업자',
      customerProblem: '창업지원 정보가 여러 기관에 흩어져 있어 본인 조건에 맞는 사업을 찾는 데 시간이 오래 걸리고, 사업계획서 작성 경험이 부족해 아이디어를 문서로 구조화하기 어렵습니다.',
      solution: '사용자 조건과 아이디어를 한 번 입력하면 비판적 진단, 조건 기반 자원 매칭, 문제-해결-시장-수익모델 구조의 사업계획서 초안을 한 흐름으로 제공합니다.',
      competitors: 'K-Startup 공고 검색, 기업마당, 창업지원기관의 개별 상담과 수기 검색',
      revenueModel: '초기에는 세종 지역 공공기관 예산으로 운영하고, 검증 후 지자체·대학·창업지원기관 대상 연간 라이선스로 확장합니다.',
    }));
  };

  const analyze = () => {
    if (!profile.ideaTitle.trim() || !profile.ideaSummary.trim() || !profile.targetCustomer.trim()) {
      setError('아이디어명, 아이디어 설명, 핵심 고객은 반드시 입력해 주세요.');
      return;
    }
    setError('');
    setStep(2);
    setIsAnalyzing(true);
    window.setTimeout(() => {
      const nextDiagnosis = createDiagnosis(profile);
      setDiagnosis(nextDiagnosis);
      setPlan(createPlan(profile, nextDiagnosis));
      setIsAnalyzing(false);
      setStep(3);
    }, 1150);
  };

  if (step === 1) {
    return (
      <div className="page-wrap flow-page">
        <StepHeader
          current={1}
          title="아이디어를 진단할 정보를 입력해 주세요."
          description="입력 내용이 구체적일수록 더 많은 항목이 ‘충족’으로 판정됩니다. 모르는 항목은 비워두어도 됩니다."
          onBack={onBack}
        />
        <section className="form-surface">
          <div className="form-section-heading form-heading-with-action">
            <span className="section-number">01</span>
            <div><h2>기본 정보</h2><p>신청자와 창업 아이디어의 기본 조건입니다.</p></div>
            <button className="sample-button" type="button" onClick={fillSample}>발표용 예시 채우기</button>
          </div>
          <div className="form-grid three">
            <Field label="이름 또는 팀명" value={profile.name} onChange={(v) => update('name', v)} placeholder="예: 세종AI팀" />
            <SelectField label="신청자 유형" value={profile.applicantType} options={applicantTypes} onChange={(v) => update('applicantType', v)} />
            <SelectField label="창업 단계" value={profile.stage} options={stages} onChange={(v) => update('stage', v)} />
          </div>
          <div className="form-grid two">
            <SelectField label="업종" value={profile.industry} options={industries} onChange={(v) => update('industry', v)} />
            <Field label="아이디어명 *" value={profile.ideaTitle} onChange={(v) => update('ideaTitle', v)} placeholder="예: AI 기반 청년 지원사업 추천 서비스" />
          </div>

          <div className="form-section-heading divided">
            <span className="section-number">02</span>
            <div><h2>문제와 해결</h2><p>누구의 어떤 문제를 어떻게 해결하는지 설명해 주세요.</p></div>
          </div>
          <TextField label="아이디어 설명 *" value={profile.ideaSummary} onChange={(v) => update('ideaSummary', v)} placeholder="서비스가 무엇을 제공하는지 2~4문장으로 적어 주세요." rows={4} helper="권장 80자 이상" />
          <div className="form-grid two">
            <TextField label="핵심 고객 *" value={profile.targetCustomer} onChange={(v) => update('targetCustomer', v)} placeholder="예: 세종시에 거주하는 19~39세 예비창업자" rows={3} />
            <TextField label="고객의 문제" value={profile.customerProblem} onChange={(v) => update('customerProblem', v)} placeholder="고객이 현재 겪고 있는 불편과 비용" rows={3} />
          </div>
          <TextField label="해결 방법" value={profile.solution} onChange={(v) => update('solution', v)} placeholder="문제를 해결하기 위해 제공할 핵심 기능과 사용자 경험" rows={4} />

          <div className="form-section-heading divided">
            <span className="section-number">03</span>
            <div><h2>시장과 수익</h2><p>현재 알고 있는 경쟁 대안과 수익 구조를 적어 주세요.</p></div>
          </div>
          <div className="form-grid two">
            <TextField label="경쟁 서비스·대안" value={profile.competitors} onChange={(v) => update('competitors', v)} placeholder="예: K-Startup 공고 검색, 수기 컨설팅" rows={3} />
            <TextField label="수익모델" value={profile.revenueModel} onChange={(v) => update('revenueModel', v)} placeholder="예: 지자체 연간 라이선스, 기관별 운영 계약" rows={3} />
          </div>

          {error && <p className="form-error boxed" role="alert"><Icon name="alert" size={17} /> {error}</p>}
          <div className="form-actions">
            <button className="ghost-button large" type="button" onClick={onBack}>취소</button>
            <button className="primary-button large" type="button" onClick={analyze}>데모 진단 실행 <Icon name="sparkles" size={18} /></button>
          </div>
        </section>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="page-wrap flow-page">
        <StepHeader current={2} title="아이디어를 분석하고 있습니다." description="입력값을 체크리스트 기준과 대조하고, 근거 문장과 사업계획서 초안을 구성합니다." onBack={onBack} />
        <section className="analysis-loader">
          <div className="loader-orbit"><span><Icon name="sparkles" size={30} /></span></div>
          <h2>{isAnalyzing ? '진단 기준 적용 중' : '분석 완료'}</h2>
          <div className="analysis-items">
            <span className="done"><Icon name="check" size={15} /> 시장성·타깃 정보 확인</span>
            <span className="done"><Icon name="check" size={15} /> 경쟁·수익모델 검증</span>
            <span><span className="mini-spinner"></span> 근거 및 불확실성 문장 생성</span>
          </div>
        </section>
      </div>
    );
  }

  return (
    <DiagnosisResult
      profile={profile}
      diagnosis={diagnosis}
      plan={plan}
      setPlan={setPlan}
      onEdit={() => setStep(1)}
      onBack={onBack}
    />
  );
}

function DiagnosisResult({ profile, diagnosis, plan, setPlan, onEdit, onBack }) {
  const [tab, setTab] = useState('diagnosis');
  const summary = diagnosis.reduce((acc, item) => {
    acc[item.status] += 1;
    return acc;
  }, { met: 0, unclear: 0, unmet: 0 });

  const downloadPlan = () => {
    const content = [
      `# ${profile.ideaTitle} 사업계획서 초안`,
      '',
      `## 1. 문제 정의\n${plan.problem}`,
      `## 2. 해결 방법\n${plan.solution}`,
      `## 3. 목표 시장\n${plan.market}`,
      `## 4. 수익모델\n${plan.revenue}`,
      `## 5. 실행 가설\n${plan.validation}`,
      '',
      '※ 발표용 데모에서 생성된 템플릿 초안입니다. 실제 제출 전 근거 자료와 수치를 검증해 주세요.',
    ].join('\n\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${profile.ideaTitle || '사업계획서'}_초안.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-wrap flow-page">
      <StepHeader current={3} title="아이디어 진단이 완료되었습니다." description="단정적인 성공 가능성 대신, 현재 입력에서 확인되는 근거와 추가 검증이 필요한 항목을 구분했습니다." onBack={onBack} />

      <section className="result-summary">
        <div>
          <span className="eyebrow">DIAGNOSIS SUMMARY</span>
          <h2>{profile.ideaTitle}</h2>
          <p>{profile.industry} · {profile.stage} · {profile.targetCustomer}</p>
        </div>
        <div className="summary-metrics">
          <div><span className="status-dot met"></span><strong>{summary.met}</strong><small>충족</small></div>
          <div><span className="status-dot unclear"></span><strong>{summary.unclear}</strong><small>불명확</small></div>
          <div><span className="status-dot unmet"></span><strong>{summary.unmet}</strong><small>미충족</small></div>
        </div>
      </section>

      <div className="tabs" role="tablist">
        <button className={tab === 'diagnosis' ? 'active' : ''} type="button" onClick={() => setTab('diagnosis')}>진단 결과</button>
        <button className={tab === 'plan' ? 'active' : ''} type="button" onClick={() => setTab('plan')}>사업계획서 초안</button>
      </div>

      {tab === 'diagnosis' ? (
        <section className="diagnosis-list">
          {diagnosis.map((item) => (
            <article className={`diagnosis-item ${item.status}`} key={item.id}>
              <div className="diagnosis-status">
                {item.status === 'met' ? <Icon name="check" size={19} /> : item.status === 'unmet' ? <Icon name="alert" size={19} /> : <Icon name="help" size={19} />}
                <span>{item.statusLabel}</span>
              </div>
              <div className="diagnosis-copy">
                <h3>{item.title}</h3>
                <p>{item.finding}</p>
                <div className="evidence-line"><strong>판정 근거</strong><span>{item.evidence}</span></div>
                {item.risk && <div className="risk-line"><Icon name="alert" size={15} /><span>{item.risk}</span></div>}
              </div>
            </article>
          ))}
          <div className="result-actions">
            <button className="ghost-button large" type="button" onClick={onEdit}><Icon name="edit" size={17} /> 입력 수정</button>
            <button className="primary-button large" type="button" onClick={() => setTab('plan')}>사업계획서 초안 보기 <Icon name="arrow" size={17} /></button>
          </div>
        </section>
      ) : (
        <section className="plan-editor">
          <div className="plan-toolbar">
            <div><h2>편집 가능한 사업계획서 초안</h2><p>각 문장을 직접 수정할 수 있습니다. 수정 내용은 현재 세션에만 유지됩니다.</p></div>
            <button className="ghost-button" type="button" onClick={downloadPlan}><Icon name="download" size={17} /> Markdown 저장</button>
          </div>
          <PlanField number="01" title="문제 정의" value={plan.problem} onChange={(value) => setPlan((prev) => ({ ...prev, problem: value }))} />
          <PlanField number="02" title="해결 방법" value={plan.solution} onChange={(value) => setPlan((prev) => ({ ...prev, solution: value }))} />
          <PlanField number="03" title="목표 시장" value={plan.market} onChange={(value) => setPlan((prev) => ({ ...prev, market: value }))} />
          <PlanField number="04" title="수익모델" value={plan.revenue} onChange={(value) => setPlan((prev) => ({ ...prev, revenue: value }))} />
          <PlanField number="05" title="실행 가설 및 검증 계획" value={plan.validation} onChange={(value) => setPlan((prev) => ({ ...prev, validation: value }))} />
          <div className="disclaimer"><Icon name="help" size={18} /><span>이 초안은 입력 내용을 구조화한 발표용 결과입니다. 시장 규모·경쟁 현황·정책 자격은 실제 자료로 추가 검증해야 합니다.</span></div>
        </section>
      )}
    </div>
  );
}

function MatchingFlow({ profile, setProfile, matching, setMatching, onBack }) {
  const [step, setStep] = useState(matching ? 3 : 1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const update = (field, value) => setProfile((prev) => ({ ...prev, [field]: value }));

  const runMatch = () => {
    setStep(2);
    setIsAnalyzing(true);
    window.setTimeout(() => {
      setMatching(createMatching(profile, resourceData));
      setIsAnalyzing(false);
      setStep(3);
    }, 1050);
  };

  if (step === 1) {
    return (
      <div className="page-wrap flow-page">
        <StepHeader current={1} title="나에게 맞는 창업 자원을 찾아보세요." description="지역·업종·창업 단계·신청자 유형을 기준으로 1차 필터링하고, 통과 또는 제외 이유를 함께 표시합니다." onBack={onBack} />
        <section className="form-surface compact-form">
          <div className="matching-intro">
            <div className="service-icon"><Icon name="map" size={26} /></div>
            <div><h2>매칭 조건</h2><p>제안서 MVP 기준에 따라 세종 지역 가상 데이터 12건을 검색합니다.</p></div>
          </div>
          <div className="form-grid two">
            <SelectField label="지역" value={profile.region} options={['세종']} onChange={(v) => update('region', v)} />
            <SelectField label="신청자 유형" value={profile.applicantType} options={applicantTypes} onChange={(v) => update('applicantType', v)} />
            <SelectField label="업종" value={profile.industry} options={industries} onChange={(v) => update('industry', v)} />
            <SelectField label="창업 단계" value={profile.stage} options={stages} onChange={(v) => update('stage', v)} />
          </div>
          <div className="matching-preview">
            <span>검색 대상</span>
            <strong>지원사업 {resourceData.supportPrograms.length}건</strong>
            <strong>창업공간 {resourceData.startupSpaces.length}건</strong>
            <small>src/data/resources.json에서 교체 가능</small>
          </div>
          <div className="form-actions">
            <button className="ghost-button large" type="button" onClick={onBack}>취소</button>
            <button className="secondary-button large" type="button" onClick={runMatch}>자원 매칭 실행 <Icon name="search" size={18} /></button>
          </div>
        </section>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="page-wrap flow-page">
        <StepHeader current={2} title="조건을 기준으로 자원을 필터링하고 있습니다." description="규칙 기반 필터가 지역·업종·단계·신청자 유형을 차례로 확인합니다." onBack={onBack} />
        <section className="analysis-loader">
          <div className="loader-orbit green"><span><Icon name="map" size={30} /></span></div>
          <h2>{isAnalyzing ? '12개 자원 조건 비교 중' : '매칭 완료'}</h2>
          <div className="analysis-items">
            <span className="done"><Icon name="check" size={15} /> 지역 및 신청자 자격 확인</span>
            <span className="done"><Icon name="check" size={15} /> 업종 및 창업 단계 확인</span>
            <span><span className="mini-spinner"></span> 추천 근거·제외 사유 구성</span>
          </div>
        </section>
      </div>
    );
  }

  return (
    <MatchingResult
      profile={profile}
      matching={matching}
      onEdit={() => setStep(1)}
      onBack={onBack}
    />
  );
}

function MatchingResult({ profile, matching, onEdit, onBack }) {
  const [type, setType] = useState('supportPrograms');
  const [showRejected, setShowRejected] = useState(false);
  const group = matching[type];
  const typeName = type === 'supportPrograms' ? '지원사업' : '창업공간';

  return (
    <div className="page-wrap flow-page">
      <StepHeader current={3} title="자원 매칭이 완료되었습니다." description="추천 결과뿐 아니라 조건에 맞지 않아 제외된 항목과 탈락 사유도 확인할 수 있습니다." onBack={onBack} />
      <section className="result-summary matching-summary">
        <div>
          <span className="eyebrow">MATCHING SUMMARY</span>
          <h2>{profile.region} · {profile.industry}</h2>
          <p>{profile.stage} · {profile.applicantType} 조건 기준</p>
        </div>
        <div className="summary-metrics">
          <div><span className="status-dot met"></span><strong>{matching.totalMatched}</strong><small>추천</small></div>
          <div><span className="status-dot unmet"></span><strong>{matching.totalRejected}</strong><small>제외</small></div>
        </div>
      </section>

      <div className="resource-controls">
        <div className="tabs compact" role="tablist">
          <button className={type === 'supportPrograms' ? 'active' : ''} type="button" onClick={() => setType('supportPrograms')}>지원사업</button>
          <button className={type === 'startupSpaces' ? 'active' : ''} type="button" onClick={() => setType('startupSpaces')}>창업공간</button>
        </div>
        <label className="toggle-row">
          <input type="checkbox" checked={showRejected} onChange={(event) => setShowRejected(event.target.checked)} />
          <span>제외 항목 보기</span>
        </label>
      </div>

      <section className="resource-section">
        <div className="resource-section-title">
          <div><span className="match-count">{group.matched.length}</span><h2>신청 가능한 {typeName}</h2></div>
          <p>모든 조건을 통과한 항목입니다.</p>
        </div>
        <div className="resource-list">
          {group.matched.length > 0 ? group.matched.map((item, index) => (
            <ResourceCard key={item.id} item={item} rank={index + 1} matched />
          )) : (
            <div className="empty-state"><Icon name="search" size={28} /><h3>모든 조건을 충족한 {typeName}이 없습니다.</h3><p>업종이나 창업 단계를 변경해 다시 검색해 보세요.</p></div>
          )}
        </div>
      </section>

      {showRejected && (
        <section className="resource-section rejected-section">
          <div className="resource-section-title">
            <div><span className="match-count rejected">{group.rejected.length}</span><h2>조건에서 제외된 {typeName}</h2></div>
            <p>한 가지 이상의 필수 조건이 일치하지 않은 항목입니다.</p>
          </div>
          <div className="resource-list">
            {group.rejected.map((item) => <ResourceCard key={item.id} item={item} matched={false} />)}
          </div>
        </section>
      )}

      <div className="result-actions standalone">
        <button className="ghost-button large" type="button" onClick={onEdit}><Icon name="refresh" size={17} /> 조건 다시 선택</button>
        <button className="primary-button large" type="button" onClick={onBack}>홈으로 돌아가기</button>
      </div>
    </div>
  );
}

function ResourceCard({ item, rank, matched }) {
  return (
    <article className={`resource-card ${matched ? '' : 'rejected-card'}`}>
      <div className="resource-main">
        <div className="resource-topline">
          {matched ? <span className="rank-badge">추천 {rank}</span> : <span className="excluded-badge">제외</span>}
          <span>{item.provider}</span>
          <span className="resource-id">{item.id}</span>
        </div>
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="resource-tags">
          <span>{item.deadline}</span>
          <span>{item.benefit}</span>
        </div>
      </div>
      <div className={`reason-box ${matched ? '' : 'rejected'}`}>
        <strong>{matched ? '추천 근거' : '제외 사유'}</strong>
        <ul>
          {(matched ? item.reasons : item.rejectionReasons).map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      </div>
    </article>
  );
}

function Field({ label, value, onChange, placeholder }) {
  const id = label.replace(/\s/g, '-');
  return (
    <label className="field-group" htmlFor={id}>
      <span className="field-label">{label}</span>
      <input id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

function SelectField({ label, value, onChange, options }) {
  const id = label.replace(/\s/g, '-');
  return (
    <label className="field-group" htmlFor={id}>
      <span className="field-label">{label}</span>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function TextField({ label, value, onChange, placeholder, rows = 3, helper }) {
  const id = label.replace(/\s/g, '-');
  return (
    <label className="field-group" htmlFor={id}>
      <span className="field-label-row"><span className="field-label">{label}</span>{helper && <small>{helper}</small>}</span>
      <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={rows} />
    </label>
  );
}

function PlanField({ number, title, value, onChange }) {
  return (
    <div className="plan-field">
      <div className="plan-field-heading"><span>{number}</span><h3>{title}</h3></div>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={5} />
    </div>
  );
}

function createDiagnosis(profile) {
  const hasMarketSignal = profile.ideaSummary.length >= 80 || /(시장|수요|고객|불편|문제|비용)/.test(profile.ideaSummary + profile.customerProblem);
  const hasTarget = profile.targetCustomer.trim().length >= 12;
  const hasProblem = profile.customerProblem.trim().length >= 25;
  const hasSolution = profile.solution.trim().length >= 35;
  const hasCompetition = profile.competitors.trim().length >= 15;
  const hasRevenue = profile.revenueModel.trim().length >= 15;

  return [
    {
      id: 'market',
      title: '시장 문제 근거',
      status: hasMarketSignal && hasProblem ? 'met' : hasMarketSignal ? 'unclear' : 'unmet',
      statusLabel: hasMarketSignal && hasProblem ? '충족' : hasMarketSignal ? '불명확' : '미충족',
      finding: hasMarketSignal && hasProblem
        ? '고객이 겪는 문제와 현재 불편이 입력되어 있어 시장 문제를 검증할 출발점이 확보되었습니다.'
        : hasMarketSignal
          ? '시장 또는 고객 문제에 대한 단서는 있으나, 발생 빈도·비용·대체 행동이 구체적이지 않습니다.'
          : '현재 입력만으로는 고객이 반드시 해결해야 할 문제인지 판단하기 어렵습니다.',
      evidence: hasProblem ? `고객 문제 서술 ${profile.customerProblem.length}자 입력` : '고객 문제 항목의 구체적 서술 부족',
      risk: !hasProblem ? '이 항목이 검증되지 않으면 실제 수요보다 솔루션 개발이 먼저 진행될 수 있습니다.' : '',
    },
    {
      id: 'target',
      title: '타깃 고객 명확성',
      status: hasTarget ? 'met' : 'unclear',
      statusLabel: hasTarget ? '충족' : '불명확',
      finding: hasTarget
        ? `핵심 고객이 “${profile.targetCustomer}”로 설정되어 초기 인터뷰 대상을 정의할 수 있습니다.`
        : '고객 범위가 넓거나 짧게 표현되어, 첫 번째 검증 대상의 우선순위가 명확하지 않습니다.',
      evidence: hasTarget ? '지역·연령·역할 중 하나 이상의 고객 속성이 포함된 서술 확인' : '핵심 고객 서술이 12자 미만',
      risk: !hasTarget ? '고객군이 넓으면 기능 우선순위와 마케팅 메시지가 동시에 흔들릴 수 있습니다.' : '',
    },
    {
      id: 'solution',
      title: '문제–해결 연결성',
      status: hasSolution ? 'met' : profile.solution.trim() ? 'unclear' : 'unmet',
      statusLabel: hasSolution ? '충족' : profile.solution.trim() ? '불명확' : '미충족',
      finding: hasSolution
        ? '핵심 기능과 사용 흐름이 문제 해결 방식으로 연결되어 있습니다.'
        : profile.solution.trim()
          ? '해결 방법이 제시되었지만 고객이 얻는 변화와 기존 방식 대비 개선점이 더 필요합니다.'
          : '해결 방법이 입력되지 않아 아이디어의 작동 방식을 판정할 수 없습니다.',
      evidence: profile.solution.trim() ? `해결 방법 ${profile.solution.length}자 입력` : '해결 방법 항목 미입력',
      risk: !hasSolution ? '기능 목록만 개발하면 고객 문제 해결 여부를 측정하기 어려울 수 있습니다.' : '',
    },
    {
      id: 'competition',
      title: '경쟁·대체재 식별',
      status: hasCompetition ? 'met' : 'unmet',
      statusLabel: hasCompetition ? '충족' : '미충족',
      finding: hasCompetition
        ? `현재 경쟁 또는 대안으로 “${profile.competitors}”가 입력되어 비교 기준을 만들 수 있습니다.`
        : '경쟁 서비스뿐 아니라 고객이 현재 사용하는 수기 방식·무료 대안도 확인되지 않았습니다.',
      evidence: hasCompetition ? '경쟁 서비스 또는 대체 행동 입력 확인' : '경쟁·대안 항목의 정보 부족',
      risk: !hasCompetition ? '대체재를 모르면 차별점이 기능 나열에 머물고, 사용 전환 장벽을 놓칠 수 있습니다.' : '',
    },
    {
      id: 'revenue',
      title: '수익모델 구체성',
      status: hasRevenue ? 'met' : profile.revenueModel.trim() ? 'unclear' : 'unmet',
      statusLabel: hasRevenue ? '충족' : profile.revenueModel.trim() ? '불명확' : '미충족',
      finding: hasRevenue
        ? `“${profile.revenueModel}”을 중심으로 지불 주체와 계약 단위를 검증할 수 있습니다.`
        : profile.revenueModel.trim()
          ? '수익 방식의 방향은 있으나 누가 얼마를 어떤 주기로 지불하는지가 불명확합니다.'
          : '수익모델이 입력되지 않아 지속가능한 운영 구조를 판단하기 어렵습니다.',
      evidence: hasRevenue ? '지불 방식 또는 계약 형태에 대한 서술 확인' : '수익모델 구체성 부족',
      risk: !hasRevenue ? '사용자와 지불자가 다를 경우, 서비스 만족도만으로 구매 전환을 설명하기 어렵습니다.' : '',
    },
  ];
}

function createPlan(profile, diagnosis) {
  const weakItems = diagnosis.filter((item) => item.status !== 'met').map((item) => item.title).join(', ');
  return {
    problem: `${profile.targetCustomer || '목표 고객'}은(는) ${profile.customerProblem || '필요한 창업 정보가 여러 기관에 분산되어 있고, 자신의 조건에 맞는 선택지를 판단하기 어렵다는 문제'}를 겪고 있다. 현재는 정보 검색과 전문가 상담에 많은 시간과 비용이 들며, 추천 결과의 근거가 명확하지 않아 의사결정 부담이 남는다.`,
    solution: `${profile.ideaTitle || '본 서비스'}는 ${profile.solution || profile.ideaSummary || '사용자 조건과 창업 아이디어를 입력받아 진단, 자원 매칭, 사업계획서 초안을 하나의 흐름으로 제공한다'}. 결과마다 판정 근거와 불확실성을 표시하고, 조건에 맞지 않는 자원은 제외 사유를 함께 제시하여 오추천 가능성을 낮춘다.`,
    market: `초기 목표 시장은 ${profile.region} 지역의 ${profile.targetCustomer || profile.applicantType + ' 예비창업자'}이다. 1차 검증에서는 10~20명의 잠재 사용자 인터뷰를 통해 정보 탐색 시간, 가장 어려운 준비 단계, 추천 근거에 대한 신뢰 요구를 확인한다. 시장 규모와 경쟁 현황은 공공 통계 및 실제 지원사업 데이터를 활용해 추가 산정해야 한다.`,
    revenue: `${profile.revenueModel || '초기에는 공공기관 예산 기반의 무상 서비스로 운영하고, 검증 후 지자체·대학·창업지원기관 대상 연간 라이선스와 운영 계약으로 확장한다.'} 장기적으로는 멘토링, 전문가 연계, 기관별 데이터 관리 기능을 부가 서비스로 검토한다.`,
    validation: `가설 1: 근거가 표시된 진단과 자원 추천은 예비창업자의 준비 시간을 줄인다. 가설 2: 제외 사유를 함께 제공하면 추천 결과에 대한 신뢰도가 높아진다. MVP에서는 사용자 10명 이상을 대상으로 과업 완료 시간, 추천 이해도, 계획서 초안 수정량을 측정한다. 우선 검증이 필요한 항목은 ${weakItems || '시장 문제의 크기와 실제 지불 의사'}이다.`,
  };
}

function createMatching(profile, data) {
  const matchGroup = (items) => {
    const matched = [];
    const rejected = [];

    items.forEach((item) => {
      const regionOk = item.region.includes(profile.region) || item.region.includes('전국');
      const industryOk = item.industries.includes('전체') || item.industries.includes(profile.industry);
      const stageOk = item.stages.includes(profile.stage);
      const applicantOk = item.applicantTypes.includes(profile.applicantType) || item.applicantTypes.includes('일반');

      const reasons = [];
      const rejectionReasons = [];
      if (regionOk) reasons.push(`지역 조건(${profile.region})에 부합합니다.`);
      else rejectionReasons.push(`지역 조건 불일치: ${profile.region} 신청 대상이 아닙니다.`);
      if (industryOk) reasons.push(`업종 조건(${profile.industry})에 부합합니다.`);
      else rejectionReasons.push(`업종 조건 불일치: ${profile.industry} 분야가 대상에 포함되지 않습니다.`);
      if (stageOk) reasons.push(`창업 단계(${profile.stage})가 지원 범위에 포함됩니다.`);
      else rejectionReasons.push(`창업 단계 불일치: ${profile.stage} 단계는 지원 범위가 아닙니다.`);
      if (applicantOk) reasons.push(`신청자 유형(${profile.applicantType})이 자격 조건에 부합합니다.`);
      else rejectionReasons.push(`신청자 유형 불일치: ${profile.applicantType} 대상 사업이 아닙니다.`);

      const enriched = { ...item, reasons, rejectionReasons };
      if (regionOk && industryOk && stageOk && applicantOk) matched.push(enriched);
      else rejected.push(enriched);
    });

    matched.sort((a, b) => b.reasons.length - a.reasons.length || a.name.localeCompare(b.name, 'ko'));
    rejected.sort((a, b) => a.rejectionReasons.length - b.rejectionReasons.length);
    return { matched, rejected };
  };

  const supportPrograms = matchGroup(data.supportPrograms);
  const startupSpaces = matchGroup(data.startupSpaces);
  return {
    supportPrograms,
    startupSpaces,
    totalMatched: supportPrograms.matched.length + startupSpaces.matched.length,
    totalRejected: supportPrograms.rejected.length + startupSpaces.rejected.length,
  };
}

export default App;
