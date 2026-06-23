import api, { route } from "@forge/api";

// Dimension metadata - mirrors the frontend DIMS array
// Used to render a readable breakdown in the posted comment
const DIMS = [
  { id: 'scope',      grp: 'Discovery',  label: 'Scope & Requirements' },
  { id: 'research',   grp: 'Discovery',  label: 'Research Needed' },
  { id: 'analysis',   grp: 'Discovery',  label: 'Analysis' },
  { id: 'complexity', grp: 'Discovery',  label: 'Complexity & Design Effort' },
  { id: 'concepts',   grp: 'Ideation',   label: 'Number of Concepts' },
  { id: 'screens',    grp: 'Ideation',   label: 'UI Scope & Screen Count' },
  { id: 'impact',     grp: 'Ideation',   label: 'Cross-product Design Impact' },
  { id: 'collab',     grp: 'Ideation',   label: 'Stakeholder & Dev Collaboration' },
  { id: 'a11y',       grp: 'Validation', label: 'Accessibility Review' },
  { id: 'usability',  grp: 'Validation', label: 'Usability Testing' },
  { id: 'buildrev',   grp: 'Validation', label: 'Build Reviews' },
  { id: 'addl',       grp: 'Additional', label: 'Additional Activities' },
];

const BANDS = [
  { name: 'XS', min: 0,  max: 12, sp: '1-2 SP' },
  { name: 'S',  min: 13, max: 24, sp: '3-5 SP' },
  { name: 'M',  min: 25, max: 36, sp: '5-8 SP' },
  { name: 'L',  min: 37, max: 48, sp: '8-13 SP' },
  { name: 'XL', min: 49, max: 60, sp: '13-21 SP' },
];

const GRP_MAX = { Discovery: 20, Ideation: 20, Validation: 15, Additional: 5 };

function getBand(score) {
  return BANDS.find(b => score >= b.min && score <= b.max) || BANDS[0];
}

function grpScore(scores, grp) {
  return DIMS.filter(d => d.grp === grp).reduce((s, d) => s + (scores[d.id] || 0), 0);
}

function totalScore(scores) {
  return DIMS.reduce((s, d) => s + (scores[d.id] || 0), 0);
}

// Builds an ADF (Atlassian Document Format) comment body from the estimation scores.
// ADF is the structured document format Jira's REST API expects for rich comments.
function buildAdfComment(scores, issueKey) {
  const total = totalScore(scores);
  const band = getBand(total);
  const groups = ['Discovery', 'Ideation', 'Validation', 'Additional'];

  // Helper to create a plain paragraph node
  const para = (...nodes) => ({
    type: 'paragraph',
    content: nodes,
  });

  // Helper to create a text node, optionally bold
  const text = (t, bold = false) => ({
    type: 'text',
    text: t,
    ...(bold ? { marks: [{ type: 'strong' }] } : {}),
  });

  // Top-level summary heading
  const headingNode = {
    type: 'heading',
    attrs: { level: 3 },
    content: [text(`UX Story Point Estimation`)],
  };

  // Score + band summary line
  const summaryNode = para(
    text(`Score: `, true),
    text(`${total}/60`),
    text(`   |   Band: `, true),
    text(`${band.name}`),
    text(`   |   Story Points: `, true),
    text(`${band.sp}`),
  );

  // Divider
  const rule = { type: 'rule' };

  // Group breakdown rows
  const groupNodes = groups.flatMap(g => {
    const gs = grpScore(scores, g);
    const max = GRP_MAX[g];
    const dimsInGrp = DIMS.filter(d => d.grp === g);

    const groupHeader = para(
      text(`${g} - ${gs}/${max}`, true),
    );

    const dimRows = dimsInGrp.map(d => {
      const val = scores[d.id];
      const scoreText = val != null ? `${val}/5` : 'Not scored';
      return para(
        text(`  ${d.label}: `),
        text(scoreText, true),
      );
    });

    return [groupHeader, ...dimRows];
  });

  const footer = para(
    text('Estimated via UX T-shirt Sizing Automation'),
  );

  return {
    type: 'doc',
    version: 1,
    content: [headingNode, summaryNode, rule, ...groupNodes, rule, footer],
  };
}

// Posts the estimation comment to the specified Jira issue.
const postComment = async (issueKey, adfBody) => {
  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body: adfBody }),
    }
  );

  if (response.ok) {
    console.log(`Posted UX estimation comment to ${issueKey}`);
  } else {
    const errorText = await response.text();
    console.error(`Failed to post comment to ${issueKey}: ${response.status} - ${errorText}`);
  }
};

// Main action handler - called by the automation rule when it fires.
// payload.issueKey: the target Jira issue key (e.g. "CXUX-1234" or resolved from "{{issue.key}}")
// payload.comment:  the plain-text comment (fallback if scores are not present)
// payload.scores:   JSON string of { dimId: 1-5 } - the full estimation breakdown
export async function addComment(payload) {
  const issueKey = payload.issueKey;
  const rawScores = payload.scores;

  // If we have structured scores, build a rich ADF comment with full breakdown
  if (rawScores) {
    let scores;
    try {
      scores = JSON.parse(rawScores);
    } catch (_) {
      console.error('Failed to parse scores JSON, falling back to plain comment');
    }

    if (scores) {
      const adfBody = buildAdfComment(scores, issueKey);
      await postComment(issueKey, adfBody);
      return;
    }
  }

  // Fallback: post the plain-text comment from the legacy field
  const comment = payload.comment || 'UX estimation complete.';
  const adfBody = {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: comment }],
      },
    ],
  };

  await postComment(issueKey, adfBody);
}
