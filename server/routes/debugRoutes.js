const express = require('express');
const router = express.Router();
const Issue = require('../models/Issue');
const { protect, authorize } = require('../middleware/auth');
const initEscalationEngine = require('../utils/escalationEngine');

// @desc    Get issue assignment diagnostic data
// @route   GET /api/debug/issue-assignment/:issueId
// @access  Private (Admin only)
router.get('/issue-assignment/:issueId', protect, authorize('admin'), async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.issueId)
      .populate('assignedMunicipality', 'name state district city')
      .populate('assignedTo', 'name email organizationName');

    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    const debug = issue.assignmentDebug || {};

    res.json({
      issueId: issue._id,
      coordinates: debug.coordinates || (issue.location ? issue.location.coordinates : []),
      reverseGeocode: debug.reverseGeocode || {},
      state: debug.state || (issue.geocodedAddress ? issue.geocodedAddress.state : ''),
      district: debug.district || (issue.geocodedAddress ? issue.geocodedAddress.district : ''),
      municipality: debug.municipality || (issue.assignedMunicipality ? issue.assignedMunicipality.name : ''),
      municipalityFound: debug.municipalityFound !== undefined ? debug.municipalityFound : !!issue.assignedMunicipality,
      municipalityApproved: debug.municipalityApproved !== undefined ? debug.municipalityApproved : !!issue.assignedTo,
      assignedMunicipality: issue.assignedMunicipality ? issue.assignedMunicipality._id : null,
      assignmentStatus: issue.assignmentStatus,
      failureReason: debug.failureReason || (issue.assignmentStatus === 'Unassigned' ? 'Assignment failed' : ''),
    });
  } catch (err) {
    console.error('Debug endpoint error:', err);
    res.status(500).json({ message: err.message || 'Server error retrieving diagnostic data' });
  }
});

// @desc    Trigger instant 3-day SLA escalation simulation for college project demo
// @route   POST /api/debug/trigger-escalation
// @access  Public in dev/test, or Admin/Higher Authority with token
router.post('/trigger-escalation', async (req, res) => {
  try {
    const { issueId, forceAll = true } = req.body || {};

    const result = await initEscalationEngine.triggerEscalationProcess({
      issueId: issueId || null,
      forceAll: forceAll !== false,
      maxAgeHours: 0, // In debug trigger, immediately treat candidate as aged
    });

    res.status(200).json({
      success: true,
      message: `Successfully escalated ${result.escalatedCount} issues to Urgent priority and alerted Higher Authorities in real time.`,
      escalatedCount: result.escalatedCount,
      escalatedIssues: result.issues.map((i) => ({
        _id: i._id,
        category: i.category,
        status: i.status,
        priority: i.priority,
        isEscalated: i.isEscalated,
        escalatedDate: i.escalatedDate,
        address: i.address,
      })),
    });
  } catch (err) {
    console.error('Trigger escalation error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to trigger escalation simulation',
    });
  }
});

module.exports = router;
