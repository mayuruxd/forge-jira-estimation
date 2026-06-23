import React, { useEffect, useRef, useState } from 'react';
import styled, { createGlobalStyle } from 'styled-components';
import { view, events, invoke } from '@forge/bridge';

// ─── FRAMEWORK DATA ───────────────────────────────────────────────────────────

const DIMS = [
  {
    id: 'scope', grp: 'Discovery', label: 'Scope & Requirements',
    q: 'How well defined are the requirements going into design?',
    opts: [
      'Fully specced - no open items',
      'Mostly defined - minor gaps',
      'Core agreed - details still evolving',
      'High-level brief - key decisions open',
      'Exploratory - scope will shift during sprint',
    ],
    descs: [
      'I have a clear brief and a quick alignment check with the product. Requirements are stable and well-defined.',
      'There are one or two small gaps - like exact wording or a minor edge case - but they won\'t affect how many screens I design.',
      'I understand the main concept, but some details still need refinement. A few decisions also need further discussion with PM and R&D.',
      'I have a high-level understanding of what to build, though several key decisions still need to be finalized.',
      'The requirements are not fully defined yet, and the scope may evolve multiple times during PI planning or throughout the sprint.',
    ],
  },
  {
    id: 'research', grp: 'Discovery', label: 'Research Needed',
    q: 'How much research is needed before you can design?',
    opts: [
      'None - existing data is sufficient',
      'Desk research only (competitor / market review)',
      'Stakeholder interviews + desk research',
      'Primary research (user interviews, surveys)',
      'Full discovery - interviews, synthesis, SWOT',
    ],
    descs: [
      'Existing insights, data, or prior research fully covers what I need to proceed with design.',
      'A quick competitor or market review is all I need - no user sessions required.',
      'I need to speak with internal stakeholders and review existing market materials.',
      'User interviews or surveys are required to validate assumptions before I can design.',
      'A full discovery sprint is needed: user interviews, synthesis, competitive SWOT, and journey mapping.',
    ],
  },
  {
    id: 'analysis', grp: 'Discovery', label: 'Analysis',
    q: 'How much analysis work is required before designing?',
    opts: [
      'Not needed - problem is well understood',
      'Light review of existing data',
      'Map key goals and decision points',
      'Map full steps, decisions and pain points',
      'Full journey map with edge cases and synthesis',
    ],
    descs: [
      'The problem space is already well understood - I can move straight into design.',
      'A quick review of existing analytics or feedback is all I need.',
      'I need to map out the key user goals and decision points to frame the design.',
      'A full task analysis covering steps, decisions, and pain points is needed before I can design.',
      'A comprehensive journey map with edge cases and synthesis is required.',
    ],
  },
  {
    id: 'complexity', grp: 'Discovery', label: 'Complexity & Design Effort',
    q: 'How complex is the design challenge?',
    opts: [
      'Minor improvement to an existing flow',
      'Small change to 1-2 workflow steps',
      'Spans multiple steps or adds one new path',
      'New flow on partially existing patterns',
      'Brand-new user journey / MVP - no prior pattern',
    ],
    descs: [
      'I am making a small visual or interaction tweak to something that already exists.',
      'I am changing one or two steps in an existing workflow - low complexity.',
      'The work spans multiple workflow steps or introduces one new path in an existing flow.',
      'I am designing a new flow that reuses some existing patterns but introduces new ones.',
      'This is a completely new user journey or MVP with no prior design patterns to reference.',
    ],
  },
  {
    id: 'concepts', grp: 'Ideation', label: 'Number of Concepts',
    q: 'How many design concepts need to be explored?',
    opts: [
      '1 concept - direction already agreed',
      '2 concepts to compare',
      '3 concepts with structured trade-off review',
      '4 concepts needing stakeholder input',
      '5+ concepts - high divergence before converging',
    ],
    descs: [
      'The design direction is already agreed - I just need to execute.',
      'Two concepts will be compared for a quick decision.',
      'Three concepts will be created and reviewed in a structured trade-off session.',
      'Four concepts are needed to satisfy stakeholder requirements before alignment.',
      'Five or more concepts are required due to high ambiguity or divergent stakeholder views.',
    ],
  },
  {
    id: 'screens', grp: 'Ideation', label: 'UI Scope & Screen Count',
    q: 'How many screens or states need to be designed?',
    opts: [
      '1 screen - minimal states',
      '2-3 screens with loading and error states',
      '4-6 screens including modals or guided steps',
      '7-9 screens with steppers or multi-path flows',
      '10+ screens with modals, errors, responsive breakpoints',
    ],
    descs: [
      'Only one screen with minimal states - straightforward execution.',
      'Two to three screens including standard loading and error states.',
      'Four to six screens with modals, overlays, or guided multi-step flows.',
      'Seven to nine screens with steppers, branches, or multi-path user flows.',
      'Ten or more screens covering all states, error paths, and responsive breakpoints.',
    ],
  },
  {
    id: 'impact', grp: 'Ideation', label: 'Cross-product Design Impact',
    q: 'How much does this work impact other products or shared patterns?',
    opts: [
      'Self-contained - no impact on other screens',
      'Affects 1 adjacent screen or small component',
      'Touches a shared pattern in a small section',
      'Changes a cross-product pattern - audit needed',
      'Navigation or global architecture change - full audit',
    ],
    descs: [
      'This work is entirely self-contained within one product area.',
      'One adjacent screen or a small component is affected.',
      'A shared pattern is touched - but only within a contained section.',
      'A cross-product pattern is being changed, requiring a design audit.',
      'This work changes global navigation or product architecture - a full audit is needed.',
    ],
  },
  {
    id: 'collab', grp: 'Ideation', label: 'Stakeholder & Dev Collaboration',
    q: 'How much structured collaboration is required?',
    opts: [
      'Minimal - quick Slack message or comment',
      '1 short call (e.g. 30-min feasibility check)',
      '2-3 sessions covering prototypes or edge cases',
      'Multiple structured sessions including a11y review',
      'Ongoing daily dev syncs throughout the sprint',
    ],
    descs: [
      'A quick Slack message or comment is all the collaboration needed.',
      'One short feasibility call with a developer or PM.',
      'Two to three structured sessions covering prototypes, edge cases, or open questions.',
      'Multiple structured sessions needed, including an accessibility review with developers.',
      'Daily syncs with developers throughout the sprint are required.',
    ],
  },
  {
    id: 'a11y', grp: 'Validation', label: 'Accessibility Review',
    q: 'What level of accessibility review is required?',
    opts: [
      'Colour contrast check only',
      'Confirm tab order matches visual flow',
      'Keyboard nav + screen reader annotations',
      'Full POUR audit - modals, forms, and error states',
      'Complete WCAG 2.2 audit - all states and breakpoints',
    ],
    descs: [
      'Only a colour contrast check is needed - no other accessibility work.',
      'Tab order needs to be confirmed for keyboard-only users.',
      'Keyboard navigation and screen reader annotations are needed for key screens.',
      'A full POUR audit covering modals, forms, and all error states is required.',
      'A complete WCAG 2.2 audit across all states, breakpoints, and dynamic data.',
    ],
  },
  {
    id: 'usability', grp: 'Validation', label: 'Usability Testing',
    q: 'What level of usability testing is planned?',
    opts: [
      'Internal team walkthrough only',
      '1-2 internal users on primary flow',
      '3-4 internal users across one persona',
      '5 internal users or 1-2 external per persona',
      '5 external users per persona',
    ],
    descs: [
      'A quick internal team walkthrough using usertesting.com - no formal sessions.',
      'One or two internal users test the primary flow.',
      'Three to four internal users cover one persona.',
      'Five internal users or one to two external users per persona.',
      'Five external users per persona - agents, supervisors, or admins.',
    ],
  },
  {
    id: 'buildrev', grp: 'Validation', label: 'Build Reviews',
    q: 'How much build review and annotation work is needed?',
    opts: [
      'Auto-generated Figma measurements only',
      'Specs + 1 annotated screen for complex states',
      'Annotations for primary flows and key states',
      'Full annotations for all screens with interaction notes',
      'Complete specs - all states, edge cases, tokens',
    ],
    descs: [
      'Auto-generated Figma measurements cover everything - no extra annotation needed.',
      'Specs plus one annotated screen for any complex states.',
      'Annotations covering primary flows and key interaction states.',
      'Full annotations for every screen with detailed interaction notes.',
      'Complete specification package covering all states, edge cases, and design tokens.',
    ],
  },
  {
    id: 'addl', grp: 'Additional', label: 'Additional Activities',
    q: 'Are there any additional activities not covered above?',
    opts: [
      'None - all effort covered above',
      'Minor tasks (e.g. quick stakeholder update)',
      'Moderate work (e.g. mid-sprint scope clarification)',
      'Notable effort (e.g. cross-team coordination, rework)',
      'Significant extra effort impacting delivery timeline',
    ],
    descs: [
      'All effort is captured in the dimensions above.',
      'Minor additional tasks like a quick stakeholder update or brief write-up.',
      'Moderate additional work such as a mid-sprint scope clarification or re-brief.',
      'Notable effort beyond the scope - cross-team coordination or partial rework.',
      'Significant unplanned extra effort that impacts the delivery timeline.',
    ],
  },
];

const BANDS = [
  { name: 'XS', min: 0,  max: 12, sp: '1-2 SP',   desc: 'Simple, well-defined. No unknowns.',              color: '#0E7A5A', bg: '#ECFDF5' },
  { name: 'S',  min: 13, max: 24, sp: '3-5 SP',   desc: 'Clear scope, some judgment calls.',               color: '#1D6FB8', bg: '#EFF6FF' },
  { name: 'M',  min: 25, max: 36, sp: '5-8 SP',   desc: 'Meaningful feature. Gate required.',              color: '#6B38B8', bg: '#F5F3FF' },
  { name: 'L',  min: 37, max: 48, sp: '8-13 SP',  desc: 'Large epic. 20% scope buffer mandatory.',         color: '#B06B00', bg: '#FFFBEB' },
  { name: 'XL', min: 49, max: 60, sp: '13-21 SP', desc: 'Very large. Split into sub-stories recommended.', color: '#C0392B', bg: '#FEF2F2' },
];

const GRP_META = {
  Discovery:  { color: '#1D6FB8', bg: '#EFF6FF', max: 20 },
  Ideation:   { color: '#6B38B8', bg: '#F5F3FF', max: 20 },
  Validation: { color: '#0E7A5A', bg: '#ECFDF5', max: 15 },
  Additional: { color: '#A8166E', bg: '#FDF2F8', max: 5  },
};

// ─── SCORING HELPERS ──────────────────────────────────────────────────────────

function getBand(score) {
  return BANDS.find(b => score >= b.min && score <= b.max) || BANDS[0];
}

function grpScore(scores, grp) {
  return DIMS.filter(d => d.grp === grp).reduce((s, d) => s + (scores[d.id] || 0), 0);
}

function totalScore(scores) {
  return DIMS.reduce((s, d) => s + (scores[d.id] || 0), 0);
}

function scoredCount(scores) {
  return DIMS.filter(d => scores[d.id] != null).length;
}

// Formats the comment body that will be posted to the Jira issue
function buildComment(scores, issueKey) {
  const total = totalScore(scores);
  const band = getBand(total);
  const groups = ['Discovery', 'Ideation', 'Validation', 'Additional'];

  const header = `UX Story Point Estimation - ${issueKey || 'Issue'}`;
  const summary = `Score: ${total}/60  |  Band: ${band.name}  |  Story Points: ${band.sp}`;
  const separator = '─'.repeat(50);

  const groupLines = groups.map(g => {
    const meta = GRP_META[g];
    const gs = grpScore(scores, g);
    const max = meta.max;
    const dimsInGrp = DIMS.filter(d => d.grp === g);
    const dimLines = dimsInGrp.map(d => {
      const val = scores[d.id];
      const scoreLabel = val != null ? `${val}/5 - ${d.opts[val - 1]}` : 'Not scored';
      return `  ${d.label}: ${scoreLabel}`;
    });
    return [`${g} (${gs}/${max})`, ...dimLines].join('\n');
  });

  return [header, separator, summary, separator, ...groupLines, separator, 'Estimated via UX T-shirt Sizing Automation'].join('\n');
}

// ─── STYLED COMPONENTS ───────────────────────────────────────────────────────

const GlobalStyle = createGlobalStyle`
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
`;

const Wrap = styled.div`
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 14px;
  color: #172B4D;
  background: #fff;
`;

// ── Header ──
const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px 8px;
  border-bottom: 1px solid #E8ECF0;
`;

const HeaderLeft = styled.div``;

const HeaderLabel = styled.div`
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${p => p.color || '#6B7280'};
`;

const HeaderTitle = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: #172B4D;
  margin-top: 1px;
`;

const StepCount = styled.div`
  font-size: 12px;
  color: #6B7280;
  font-variant-numeric: tabular-nums;
`;

// ── Section breadcrumb ──
const BreadcrumbRow = styled.div`
  display: flex;
  align-items: center;
  padding: 8px 14px 0;
  gap: 0;
`;

const BreadcrumbItem = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 20px;
  border: none;
  background: ${p => p.active ? p.color : p.done ? '#F1F5F9' : 'transparent'};
  color: ${p => p.active ? '#fff' : p.done ? '#475569' : '#9CA3AF'};
  font-size: 11px;
  font-weight: ${p => p.active ? 600 : 500};
  cursor: ${p => p.done ? 'pointer' : 'default'};
  white-space: nowrap;
`;

const BreadcrumbLine = styled.div`
  height: 1px;
  flex: 1;
  background: #E2E8F0;
  min-width: 8px;
`;

// ── Progress bar ──
const ProgressBarWrap = styled.div`
  padding: 6px 14px 0;
`;

const ProgressTrack = styled.div`
  height: 4px;
  background: #F1F5F9;
  border-radius: 4px;
  overflow: hidden;
`;

const ProgressFill = styled.div`
  height: 100%;
  border-radius: 4px;
  background: ${p => p.color || '#1D6FB8'};
  width: ${p => p.pct}%;
  transition: width 0.25s ease;
`;

// ── Dimension card ──
const DimCard = styled.div`
  padding: 12px 14px 8px;
`;

const DimQuestion = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: #172B4D;
  line-height: 1.45;
  margin-bottom: 10px;
`;

// ── Option cards ──
const OptionList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
`;

const OptionCard = styled.button`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 6px;
  border: 1.5px solid ${p => p.selected ? p.color : '#E2E8F0'};
  background: ${p => p.selected ? p.bg : '#fff'};
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s, background 0.15s;
  width: 100%;

  &:hover {
    border-color: ${p => p.color};
    background: ${p => p.bg};
  }
`;

const OptionNum = styled.div`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: ${p => p.selected ? p.color : '#F1F5F9'};
  color: ${p => p.selected ? '#fff' : '#64748B'};
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
`;

const OptionText = styled.div``;

const OptionLabel = styled.div`
  font-size: 12px;
  font-weight: 600;
  color: ${p => p.selected ? p.color : '#374151'};
  line-height: 1.3;
`;

const OptionDesc = styled.div`
  font-size: 11px;
  color: #6B7280;
  margin-top: 2px;
  line-height: 1.4;
`;

// ── Navigation row ──
const NavRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px 12px;
  border-top: 1px solid #F1F5F9;
  margin-top: 8px;
`;

const NavLeft = styled.div`
  display: flex;
  gap: 6px;
`;

const BtnBase = styled.button`
  padding: 7px 14px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: opacity 0.15s;
  &:disabled { opacity: 0.45; cursor: default; }
`;

const BtnPrimary = styled(BtnBase)`
  background: ${p => p.color || '#0052CC'};
  color: #fff;
  &:hover:not(:disabled) { opacity: 0.88; }
`;

const BtnSecondary = styled(BtnBase)`
  background: #F1F5F9;
  color: #475569;
  border: 1px solid #CBD5E1;
  &:hover:not(:disabled) { background: #E2E8F0; }
`;

const BtnGhost = styled(BtnBase)`
  background: transparent;
  color: #94A3B8;
  border: 1px solid #E2E8F0;
  &:hover:not(:disabled) { background: #F8FAFC; color: #64748B; }
`;

// ── Results page ──
const ResultsWrap = styled.div`
  padding: 14px;
`;

const ScoreHero = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border-radius: 8px;
  background: ${p => p.bg};
  border: 1.5px solid ${p => p.color}30;
  margin-bottom: 12px;
`;

const ScoreNumber = styled.div`
  font-size: 36px;
  font-weight: 800;
  color: ${p => p.color};
  line-height: 1;
`;

const ScoreOf = styled.div`
  font-size: 13px;
  color: #94A3B8;
  font-weight: 500;
`;

const BandBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 20px;
  background: ${p => p.color};
  color: #fff;
  font-size: 13px;
  font-weight: 700;
`;

const SpRange = styled.div`
  font-size: 18px;
  font-weight: 700;
  color: ${p => p.color};
  margin-top: 2px;
`;

const BandDesc = styled.div`
  font-size: 11px;
  color: #6B7280;
  margin-top: 3px;
`;

const GroupBars = styled.div`
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 12px;
`;

const GroupBarRow = styled.div``;

const GroupBarLabel = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  margin-bottom: 3px;
`;

const GroupName = styled.span`
  font-weight: 600;
  color: ${p => p.color};
`;

const GroupBarScore = styled.span`
  color: #64748B;
`;

const BarTrack = styled.div`
  height: 6px;
  background: #F1F5F9;
  border-radius: 4px;
  overflow: hidden;
`;

const BarFill = styled.div`
  height: 100%;
  border-radius: 4px;
  background: ${p => p.color};
  width: ${p => p.pct}%;
  transition: width 0.3s ease;
`;

const IssueKeyRow = styled.div`
  margin-bottom: 10px;
`;

const FieldLabel = styled.label`
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 4px;
`;

const FieldHint = styled.div`
  font-size: 10px;
  color: #9CA3AF;
  margin-top: 3px;
`;

const InputField = styled.input`
  width: 100%;
  padding: 7px 10px;
  border: 1.5px solid #E2E8F0;
  border-radius: 5px;
  font-size: 13px;
  color: #172B4D;
  outline: none;
  font-family: inherit;
  &:focus { border-color: #0052CC; }
`;

const ActionsRow = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const ApplyBtn = styled(BtnPrimary)`
  flex: 1;
  font-size: 13px;
  padding: 9px 18px;
`;

const RestartBtn = styled(BtnSecondary)`
  font-size: 12px;
`;

const SuccessBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  background: #ECFDF5;
  border: 1.5px solid #6EE7B7;
  border-radius: 6px;
  font-size: 12px;
  color: #065F46;
  font-weight: 500;
`;

// ─── APP ─────────────────────────────────────────────────────────────────────

const GROUPS_ORDER = ['Discovery', 'Ideation', 'Validation', 'Additional'];

function getGrpForStep(step) {
  return DIMS[step]?.grp;
}

function getStepsInGrp(grp) {
  return DIMS.reduce((acc, d, i) => { if (d.grp === grp) acc.push(i); return acc; }, []);
}

function isGrpDone(grp, scores) {
  return DIMS.filter(d => d.grp === grp).every(d => scores[d.id] != null);
}

export default function App() {
  const formRef = useRef(null);

  // step: 0-11 = scoring dim at that index; 12 = results
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState({});
  const [issueKey, setIssueKey] = useState('{{issue.key}}');
  const [submitted, setSubmitted] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isPanelMode, setIsPanelMode] = useState(false);

  // Load context - detect if running as issue panel or automation config
  useEffect(() => {
    view.getContext().then((ctx) => {
      const extension = ctx?.extension;
      const moduleType = ctx?.moduleType || '';

      if (moduleType === 'jira:issuePanel' || extension?.type === 'jira:issuePanel') {
        // Panel mode: pre-fill issue key from context
        setIsPanelMode(true);
        const key = extension?.issue?.key || extension?.issueKey || '';
        if (key) setIssueKey(key);
      } else {
        // Automation config mode: restore previously saved inputs
        const inputs = extension?.data?.inputs || {};
        if (inputs.issueKey && inputs.issueKey !== '{{issue.key}}') {
          setIssueKey(inputs.issueKey);
        }
        if (inputs.comment && inputs.scores) {
          try {
            const parsed = JSON.parse(inputs.scores);
            setScores(parsed);
            setStep(12);
            setSubmitted(true);
          } catch (_) {}
        }
      }
    });

    // Listen for the automation rule save event (automation mode only)
    const sub = events.on('AUTOMATION_ACTION_SUBMIT', () => {
      if (step === 12 && !submitted) {
        handleApply();
      }
    });
    return () => sub.then(s => s.unsubscribe());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sub = events.on('AUTOMATION_ACTION_VALIDATE_RULE_EVENT', ({ isValidating: v }) => {
      setIsValidating(v);
    });
    return () => sub.then(s => s.unsubscribe());
  }, []);

  const dim = DIMS[step];
  const activeGrp = dim?.grp;
  const activeGrpMeta = activeGrp ? GRP_META[activeGrp] : null;
  const currentScore = dim ? scores[dim.id] : null;

  function selectScore(val) {
    const next = { ...scores, [dim.id]: val };
    setScores(next);
  }

  function goNext() {
    if (step < DIMS.length - 1) {
      setStep(step + 1);
    } else {
      setStep(12); // go to results
    }
  }

  function goBack() {
    if (step === 12) {
      setStep(DIMS.length - 1);
    } else if (step > 0) {
      setStep(step - 1);
    }
  }

  function skipDim() {
    // Skip = don't score (leave null), move forward
    goNext();
  }

  function jumpToGrp(grp) {
    const firstStep = getStepsInGrp(grp)[0];
    if (firstStep != null) setStep(firstStep);
  }

  async function handleApply() {
    const comment = buildComment(scores, issueKey);
    if (isPanelMode) {
      await invoke('postComment', { issueKey, comment, scores: JSON.stringify(scores) });
    } else {
      view.submit({ issueKey, comment, scores: JSON.stringify(scores) });
    }
    setSubmitted(true);
  }

  function restart() {
    setScores({});
    setStep(0);
    setSubmitted(false);
  }

  const total = totalScore(scores);
  const band = getBand(total);
  const scored = scoredCount(scores);
  const pct = (scored / DIMS.length) * 100;

  // ── Breadcrumb ──
  function renderBreadcrumb() {
    return (
      <BreadcrumbRow>
        {GROUPS_ORDER.map((g, i) => {
          const meta = GRP_META[g];
          const done = isGrpDone(g, scores) && g !== activeGrp;
          const active = g === activeGrp;
          const firstStep = getStepsInGrp(g)[0];
          const reachable = firstStep <= step || done;
          return (
            <React.Fragment key={g}>
              {i > 0 && <BreadcrumbLine />}
              <BreadcrumbItem
                color={meta.color}
                active={active}
                done={done && !active}
                onClick={() => reachable ? jumpToGrp(g) : null}
              >
                {done && !active ? '✓ ' : ''}{g}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbRow>
    );
  }

  // ── Stepper view ──
  if (step < 12) {
    const grpSteps = getStepsInGrp(activeGrp);
    const posInGrp = grpSteps.indexOf(step) + 1;

    return (
      <Wrap>
        <GlobalStyle />
        <Header>
          <HeaderLeft>
            <HeaderLabel color={activeGrpMeta.color}>
              UX Estimation · Score Dimensions
            </HeaderLabel>
            <HeaderTitle>{dim.label}</HeaderTitle>
          </HeaderLeft>
          <StepCount>{step + 1} / {DIMS.length}</StepCount>
        </Header>

        {renderBreadcrumb()}

        <ProgressBarWrap>
          <ProgressTrack>
            <ProgressFill pct={pct} color={activeGrpMeta.color} />
          </ProgressTrack>
        </ProgressBarWrap>

        <DimCard>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: activeGrpMeta.color }}>
              {activeGrp} {posInGrp}/{grpSteps.length}
            </div>
            <div style={{ fontSize: 11, color: '#9CA3AF' }}>
              {scored} scored
            </div>
          </div>

          <DimQuestion>{dim.q}</DimQuestion>

          <OptionList>
            {dim.opts.map((opt, i) => {
              const val = i + 1;
              const selected = currentScore === val;
              return (
                <OptionCard
                  key={val}
                  selected={selected}
                  color={activeGrpMeta.color}
                  bg={activeGrpMeta.bg}
                  onClick={() => selectScore(val)}
                  disabled={isValidating}
                >
                  <OptionNum selected={selected} color={activeGrpMeta.color}>{val}</OptionNum>
                  <OptionText>
                    <OptionLabel selected={selected} color={activeGrpMeta.color}>{opt}</OptionLabel>
                    <OptionDesc>{dim.descs[i]}</OptionDesc>
                  </OptionText>
                </OptionCard>
              );
            })}
          </OptionList>
        </DimCard>

        <NavRow>
          <NavLeft>
            <BtnSecondary onClick={goBack} disabled={step === 0 || isValidating}>
              Back
            </BtnSecondary>
            <BtnGhost onClick={skipDim} disabled={isValidating}>
              Skip
            </BtnGhost>
          </NavLeft>
          <BtnPrimary
            color={activeGrpMeta.color}
            onClick={goNext}
            disabled={currentScore == null || isValidating}
          >
            {step === DIMS.length - 1 ? 'See Results' : 'Next'}
          </BtnPrimary>
        </NavRow>
      </Wrap>
    );
  }

  // ── Results view ──
  return (
    <Wrap>
      <GlobalStyle />
      <Header>
        <HeaderLeft>
          <HeaderLabel color={band.color}>UX Estimation · Results</HeaderLabel>
          <HeaderTitle>Story Point Estimate</HeaderTitle>
        </HeaderLeft>
        <div style={{ fontSize: 11, color: '#9CA3AF' }}>{scored}/12 scored</div>
      </Header>

      <ResultsWrap>
        <ScoreHero bg={band.bg} color={band.color}>
          <div>
            <ScoreNumber color={band.color}>{total}</ScoreNumber>
            <ScoreOf>out of 60</ScoreOf>
          </div>
          <div>
            <BandBadge color={band.color}>{band.name}</BandBadge>
            <SpRange color={band.color}>{band.sp}</SpRange>
            <BandDesc>{band.desc}</BandDesc>
          </div>
        </ScoreHero>

        <GroupBars>
          {GROUPS_ORDER.map(g => {
            const meta = GRP_META[g];
            const gs = grpScore(scores, g);
            const pctFill = (gs / meta.max) * 100;
            return (
              <GroupBarRow key={g}>
                <GroupBarLabel>
                  <GroupName color={meta.color}>{g}</GroupName>
                  <GroupBarScore>{gs} / {meta.max}</GroupBarScore>
                </GroupBarLabel>
                <BarTrack>
                  <BarFill pct={pctFill} color={meta.color} />
                </BarTrack>
              </GroupBarRow>
            );
          })}
        </GroupBars>

        <IssueKeyRow>
          <FieldLabel htmlFor="ik-field">Issue Key</FieldLabel>
          <InputField
            id="ik-field"
            value={issueKey}
            onChange={e => setIssueKey(e.target.value)}
            disabled={isValidating}
            placeholder="{{issue.key}}"
          />
          <FieldHint>Use {'{{issue.key}}'} to dynamically target the triggering issue, or enter a specific key like CXUX-1234.</FieldHint>
        </IssueKeyRow>

        {submitted ? (
          <SuccessBanner>
            {isPanelMode
              ? `Estimate posted - ${band.sp} (${band.name}) comment added to ${issueKey}.`
              : `Estimate applied - ${band.sp} (${band.name}) will be posted when this rule fires.`}
          </SuccessBanner>
        ) : (
          <ActionsRow>
            <ApplyBtn
              color={band.color}
              onClick={handleApply}
              disabled={isValidating}
            >
              Apply Estimate - {band.sp}
            </ApplyBtn>
            <RestartBtn onClick={restart} disabled={isValidating}>
              Re-score
            </RestartBtn>
          </ActionsRow>
        )}

        {submitted && (
          <div style={{ marginTop: 8, textAlign: 'right' }}>
            <BtnGhost onClick={restart} disabled={isValidating} style={{ fontSize: 11 }}>
              Re-score
            </BtnGhost>
          </div>
        )}
      </ResultsWrap>
    </Wrap>
  );
}
