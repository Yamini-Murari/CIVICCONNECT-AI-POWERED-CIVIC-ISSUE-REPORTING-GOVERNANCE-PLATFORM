const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Municipality = require('../models/Municipality');
const Issue = require('../models/Issue');
const State = require('../models/State');
const District = require('../models/District');

async function seed() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB Connected.');

  const DEMO_PASSWORD = 'Password123!';
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, salt);
  await State.findOneAndUpdate(
    { name: 'andhra pradesh' },
    { name: 'andhra pradesh' },
    { upsert: true, new: true }
  );

  await District.findOneAndUpdate(
    { name: 'gudivada', stateName: 'andhra pradesh' },
    { name: 'gudivada', stateName: 'andhra pradesh' },
    { upsert: true, new: true }
  );

  // 2. Seed Admin
  const admin = await User.findOneAndUpdate(
    { email: 'admin.demo@civicconnect.com' },
    {
      name: 'System Administrator (Demo)',
      email: 'admin.demo@civicconnect.com',
      password: hashedPassword,
      phone: '9900000001',
      role: 'admin',
      approvalStatus: 'approved',
      isVerified: true,
      isActive: true,
    },
    { upsert: true, new: true }
  );
  console.log('✓ Admin demo account ready:', admin.email);

  // 3. Seed Higher Authority
  const authority = await User.findOneAndUpdate(
    { email: 'authority.demo@civicconnect.com' },
    {
      name: 'Dr. K. Srinivas Rao (Regional Commissioner)',
      email: 'authority.demo@civicconnect.com',
      password: hashedPassword,
      phone: '9900000002',
      role: 'higher_authority',
      approvalStatus: 'approved',
      isVerified: true,
      isActive: true,
      location: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
      },
    },
    { upsert: true, new: true }
  );
  console.log('✓ Higher Authority demo account ready:', authority.email);

  // 4. Seed Municipality User
  const municipalityUser = await User.findOneAndUpdate(
    { email: 'municipality.demo@civicconnect.com' },
    {
      name: 'Gudivada Zonal Office',
      email: 'municipality.demo@civicconnect.com',
      password: hashedPassword,
      phone: '9900000003',
      role: 'municipality',
      approvalStatus: 'approved',
      isVerified: true,
      isActive: true,
      organizationName: 'Gudivada Municipal Corporation',
      location: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
      },
    },
    { upsert: true, new: true }
  );
  console.log('✓ Municipality demo account ready:', municipalityUser.email);

  // 5. Seed Municipality Document
  const muniDoc = await Municipality.findOneAndUpdate(
    { name: 'Gudivada Zone 4' },
    {
      name: 'Gudivada Zone 4',
      state: 'andhra pradesh',
      district: 'krishna',
      city: 'gachibowli',
      pincodes: ['500032', '500081', '500084', '500019'],
      adminUser: municipalityUser._id,
      contactEmail: municipalityUser.email,
      contactPhone: municipalityUser.phone,
      boundary: {
        type: 'Polygon',
        coordinates: [
          [
            [78.33, 17.42],
            [78.38, 17.42],
            [78.38, 17.46],
            [78.33, 17.46],
            [78.33, 17.42],
          ],
        ],
      },
    },
    { upsert: true, returnDocument: 'after' }
  );
  console.log('✓ Municipality jurisdiction ready:', muniDoc.name);

  // 6. Seed Citizen
  const citizen = await User.findOneAndUpdate(
    { email: 'citizen.demo@civicconnect.com' },
    {
      name: 'Ananya Sharma (Citizen)',
      email: 'citizen.demo@civicconnect.com',
      password: hashedPassword,
      phone: '9900000004',
      role: 'citizen',
      approvalStatus: 'approved',
      isVerified: true,
      isActive: true,
      location: {
        state: 'tandhra pradesh',
        district: 'krishna',
        city: 'gudivada',
      },
    },
    { upsert: true, new: true }
  );
  console.log('✓ Citizen demo account ready:', citizen.email);

  // 7. Seed Demonstration Issues
  const sampleMedia1 = 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop';
  const sampleMedia2 = 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop';
  const sampleProof = 'https://images.unsplash.com/photo-1590402494682-cd3fb53b1f70?w=800&auto=format&fit=crop';

  // Issue A: Urgent / High AI Priority pending issue
  const issueA = await Issue.findOneAndUpdate(
    { address: 'Financial District Main Road, Gudivada,Andhra pradesh' },
    {
      category: 'water',
      description: 'Severe high pressure main water line burst causing road collapse and flood risk near school zone.',
      mediaUrl: sampleMedia1,
      mediaResourceType: 'image',
      location: {
        type: 'Point',
        coordinates: [78.3489, 17.4401], // [lng, lat]
      },
      address: 'Main Road, Gudivada, andhra pradesh',
      accuracy: 8,
      reportedBy: citizen._id,
      assignedTo: municipalityUser._id,
      assignedMunicipality: muniDoc._id,
      assignmentStatus: 'Assigned',
      geocodedAddress: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
        pincode: '521301',
      },
      status: 'Pending',
      priority: 'urgent',
      severityScore: 92,
      priorityReason: 'Critical keyword: "flood"; High-impact category: water; Sensitive infrastructure: school',
      isEscalated: false,
      supportCount: 14,
      supporters: [citizen._id],
      history: [
        {
          status: 'Pending',
          updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
          comment: 'Report submitted by citizen with verified GPS',
        },
      ],
    },
    { upsert: true, new: true }
  );

  // Issue B: In Progress issue
  await Issue.findOneAndUpdate(
    { address: 'DLF Cybercity Access Lane, Gudivada,Andhra pradesh' },
    {
      category: 'roads',
      description: 'Dangerous pothole cluster causing vehicle skids during morning transit.',
      mediaUrl: sampleMedia2,
      mediaResourceType: 'image',
      location: {
        type: 'Point',
        coordinates: [78.3589, 17.4455],
      },
      address: 'DLF Cybercity Access Lane, Gudivada,Andhra pradesh',
      accuracy: 10,
      reportedBy: citizen._id,
      assignedTo: municipalityUser._id,
      assignedMunicipality: muniDoc._id,
      assignmentStatus: 'Assigned',
      geocodedAddress: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
        pincode: '521301',
      },
      status: 'In Progress',
      priority: 'high',
      severityScore: 68,
      priorityReason: 'High-severity keyword: "dangerous"; Category: roads',
      isEscalated: false,
      supportCount: 6,
      history: [
        {
          status: 'Pending',
          updatedAt: new Date(Date.now() - 36 * 60 * 60 * 1000),
          comment: 'Issue reported',
        },
        {
          status: 'In Progress',
          updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
          updatedBy: municipalityUser._id,
          comment: 'Municipal inspection crew dispatched with asphalt patch unit',
        },
      ],
    },
    { upsert: true, new: true }
  );

  // Issue C: Resolved issue with photographic proof
  await Issue.findOneAndUpdate(
    { address: 'Bio-Diversity Park Entrance, gudivada,andhra pradesh' },
    {
      category: 'garbage',
      description: 'Commercial waste accumulation obstructing pedestrian walkway.',
      mediaUrl: sampleMedia1,
      mediaResourceType: 'image',
      location: {
        type: 'Point',
        coordinates: [78.3655, 17.4322],
      },
      address: '  Bio-Diversity Park Entrance, gudivada,andhra pradesh',
      accuracy: 6,
      reportedBy: citizen._id,
      assignedTo: municipalityUser._id,
      assignedMunicipality: muniDoc._id,
      assignmentStatus: 'Assigned',
      geocodedAddress: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
        pincode: '521301',
      },
      status: 'Resolved',
      priority: 'medium',
      severityScore: 42,
      isEscalated: false,
      supportCount: 8,
      resolutionProof: {
        mediaUrl: sampleProof,
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
        comments: 'Waste cleared completely by sanitation truck #402. Disinfected sidewalk.',
      },
      history: [
        {
          status: 'Pending',
          updatedAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
        },
        {
          status: 'In Progress',
          updatedAt: new Date(Date.now() - 20 * 60 * 60 * 1000),
        },
        {
          status: 'Resolved',
          updatedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
          updatedBy: municipalityUser._id,
          comment: 'Site cleared and sanitized with photographic verification.',
        },
      ],
    },
    { upsert: true, new: true }
  );

  // Issue D: 3-Day SLA Escalated issue
  await Issue.findOneAndUpdate(
    { address: 'Old Bombay Highway Overpass, gudivada,andhra pradesh' },
    {
      category: 'drainage',
      description: 'Open sewage overflow causing health hazard for nearby apartments. Inactivity > 3 days.',
      mediaUrl: sampleMedia2,
      mediaResourceType: 'image',
      location: {
        type: 'Point',
        coordinates: [78.3412, 17.4388],
      },
      address: '  Old Bombay Highway Overpass, gudivada,andhra pradesh',
      accuracy: 9,
      reportedBy: citizen._id,
      assignedTo: municipalityUser._id,
      assignedMunicipality: muniDoc._id,
      assignmentStatus: 'Assigned',
      geocodedAddress: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
        pincode: '521301',
      },
      status: 'Pending',
      priority: 'urgent',
      severityScore: 95,
      isEscalated: true,
      escalatedDate: new Date(Date.now() - 2 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days old
      supportCount: 22,
      history: [
        {
          status: 'Pending',
          updatedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          comment: 'Initial report submitted',
        },
        {
          status: 'Pending',
          updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
          comment: 'Automatically escalated due to no action for 3 days',
        },
      ],
    },
    { upsert: true, new: true }
  );

  // Issue E: Duplicate issue linked to Issue A
  await Issue.findOneAndUpdate(
    { address: 'Financial District Junction Road, gudivada,andhra pradesh' },
    {
      category: 'water',
      description: 'Major water pipe explosion and flood near the school road intersection.',
      mediaUrl: sampleMedia1,
      mediaResourceType: 'image',
      location: {
        type: 'Point',
        coordinates: [78.3491, 17.4404], // within ~30m of Issue A
      },
      address: '  Financial District Junction Road, gudivada,andhra pradesh',
      accuracy: 12,
      reportedBy: citizen._id,
      assignedTo: municipalityUser._id,
      assignedMunicipality: muniDoc._id,
      assignmentStatus: 'Assigned',
      geocodedAddress: {
        state: 'andhra pradesh',
        district: 'krishna',
        city: 'gudivada',
        pincode: '521301',
      },
      status: 'Pending',
      priority: 'urgent',
      severityScore: 88,
      duplicateStatus: 'Duplicate',
      duplicateConfidence: 91.5,
      matchedIssueId: issueA._id,
      mlProcessed: true,
      mlProcessedAt: new Date(),
      isEscalated: false,
      supportCount: 3,
    },
    { upsert: true, new: true }
  );

  console.log('\n========================================');
  console.log('✓ DEMO SEEDING COMPLETED SUCCESSFULLY!');
  console.log('========================================');
  console.log('Standard Demo Credentials (Password: Password123!)');
  console.log('1. Citizen:            citizen.demo@civicconnect.com');
  console.log('2. Municipality:       municipality.demo@civicconnect.com');
  console.log('3. Higher Authority:   authority.demo@civicconnect.com');
  console.log('4. System Admin:       admin.demo@civicconnect.com');
  console.log('========================================\n');

  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
