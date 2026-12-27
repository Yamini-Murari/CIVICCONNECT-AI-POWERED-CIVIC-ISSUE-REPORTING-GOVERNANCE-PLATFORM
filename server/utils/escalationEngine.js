const cron = require('node-cron');
const Issue = require('../models/Issue');
const User = require('../models/User');
const { createNotification, emitRealtimeEvent } = require('./notificationService');
const { manualLog } = require('../middleware/logger');

/**
 * Escalates a single issue document and emits notifications + realtime events.
 *
 * @param {Object} issue - Mongoose Issue document (populated with assignedTo)
 * @param {string} [reason] - Reason for escalation
 * @returns {Promise<Object>} The updated issue
 */
async function escalateIssueDoc(issue, reason = 'Automatically escalated due to no action for 3 days') {
  issue.isEscalated = true;
  issue.escalatedDate = new Date();
  issue.priority = 'urgent';

  if (!Array.isArray(issue.history)) issue.history = [];
  issue.history.push({
    status: issue.status || 'Pending',
    comment: reason,
    updatedAt: new Date(),
  });

  await issue.save();

  // Log the escalation
  const logUserId = issue.assignedTo?._id || issue.assignedTo || issue.reportedBy;
  if (logUserId) {
    await manualLog({
      user: logUserId,
      role: 'higher_authority',
      action: 'Automated Escalation',
      targetType: 'Issue',
      targetId: issue._id,
      metadata: { reason, priority: 'urgent' },
    }).catch(() => {});
  }

  // Find Higher Authority for this region
  let haFilter = { role: 'higher_authority', approvalStatus: 'approved' };
  if (issue.assignedTo && issue.assignedTo.location && issue.assignedTo.location.district) {
    haFilter['location.district'] = issue.assignedTo.location.district;
  } else if (issue.geocodedAddress && issue.geocodedAddress.district) {
    haFilter['location.district'] = issue.geocodedAddress.district;
  }

  const higherAuthorities = await User.find(haFilter);
  const city = issue.assignedTo?.location?.city || issue.geocodedAddress?.city || 'Local Area';

  for (const ha of higherAuthorities) {
    await createNotification({
      recipient: ha._id,
      role: 'higher_authority',
      title: 'Urgent: Issue Escalated',
      message: `An issue (${issue.category}) in ${city} has been escalated to Urgent priority due to SLA timeout.`,
      type: 'escalation',
      priority: 'urgent',
      relatedIssue: issue._id,
    }).catch(() => {});
  }

  // Realtime: alert all relevant parties
  emitRealtimeEvent('issue:escalated', {
    _id: issue._id,
    category: issue.category,
    status: issue.status,
    priority: issue.priority,
    isEscalated: true,
    escalatedDate: issue.escalatedDate,
    address: issue.address,
    assignedTo: issue.assignedTo,
  }, ['admin_global', 'platform_global', `user_${issue.reportedBy}`]);

  return issue;
}

/**
 * Triggers escalation process programmatically (for scheduled SLA jobs & demo endpoints).
 *
 * @param {Object} options
 * @param {string} [options.issueId] - Specific issue to escalate
 * @param {boolean} [options.forceAll] - Force escalation on all pending issues regardless of age
 * @param {number} [options.maxAgeHours=72] - SLA threshold in hours
 * @returns {Promise<{ escalatedCount: number, issues: Array }>}
 */
async function triggerEscalationProcess({ issueId = null, forceAll = false, maxAgeHours = 72 } = {}) {
  const escalatedIssues = [];

  if (issueId) {
    const issue = await Issue.findById(issueId).populate('assignedTo');
    if (!issue) {
      throw new Error(`Issue ${issueId} not found`);
    }
    const updated = await escalateIssueDoc(issue, 'Simulated 3-day aging SLA escalation for evaluation demo');
    escalatedIssues.push(updated);
  } else {
    const query = {
      status: { $in: ['Pending', 'In Progress'] },
      isEscalated: false,
      isDeleted: false,
    };

    if (!forceAll) {
      const thresholdDate = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
      query.createdAt = { $lt: thresholdDate };
    }

    let candidates = await Issue.find(query).sort('createdAt').populate('assignedTo');

    // If no candidate met the age criteria but force was desired or none found for demo, pick the oldest pending
    if (candidates.length === 0 && forceAll) {
      candidates = await Issue.find({ status: 'Pending', isEscalated: false, isDeleted: false })
        .sort('createdAt')
        .limit(5)
        .populate('assignedTo');
    }

    for (const cand of candidates) {
      const updated = await escalateIssueDoc(cand, 'SLA escalation: 3-day threshold reached');
      escalatedIssues.push(updated);
    }
  }

  return {
    escalatedCount: escalatedIssues.length,
    issues: escalatedIssues,
  };
}

const initEscalationEngine = () => {
  // Run every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    console.log('[Escalation Engine] Running periodic 6-hour SLA check...');
    try {
      const result = await triggerEscalationProcess({ maxAgeHours: 72 });
      if (result.escalatedCount > 0) {
        console.log(`[Escalation Engine] Successfully escalated ${result.escalatedCount} aged issues.`);
      }
    } catch (error) {
      console.error('[Escalation Engine Error]:', error);
    }
  });
};

initEscalationEngine.escalateIssueDoc = escalateIssueDoc;
initEscalationEngine.triggerEscalationProcess = triggerEscalationProcess;

module.exports = initEscalationEngine;
