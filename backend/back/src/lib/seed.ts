import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDB } from '@/lib/db.js'
import { logger } from '@/lib/logger.js'
import { User } from '@/modules/users/user-model.js'
import { Ticket } from '@/modules/tickets/ticket-model.js'

export async function seedDatabase(): Promise<void> {
  const defaultPasswordHash = await bcrypt.hash('password123', 10)
  const userCount = await User.countDocuments()

  if (userCount > 0) {
    // Ensure any pre-auth seeded users have a hashed password and valid role ('employee' | 'agent' | 'admin')
    await User.updateMany({ role: 'user' as unknown as string }, { $set: { role: 'employee' } })
    await User.updateMany(
      { $or: [{ password: { $exists: false } }, { password: '' }, { password: null }] },
      { $set: { password: defaultPasswordHash } }
    )
    const hasAdmin = await User.exists({ role: 'admin' })
    if (!hasAdmin) {
      await User.create({
        name: 'Elena Rostova',
        email: 'elena.admin@company.internal',
        role: 'admin',
        department: 'IT Administration',
        password: defaultPasswordHash,
      })
    }
    logger.info('Database already has users; verified roles and passwords', { userCount })
    return
  }

  logger.info('Seeding initial users and support tickets...')

  const [alice, bob, priya, marcus] = await User.insertMany([
    {
      name: 'Alice Johnson',
      email: 'alice.johnson@company.internal',
      role: 'employee',
      department: 'Product Design',
      password: defaultPasswordHash,
    },
    {
      name: 'Bob Patel',
      email: 'bob.patel@company.internal',
      role: 'employee',
      department: 'Engineering',
      password: defaultPasswordHash,
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@company.internal',
      role: 'agent',
      department: 'IT Support',
      password: defaultPasswordHash,
    },
    {
      name: 'Marcus Chen',
      email: 'marcus.chen@company.internal',
      role: 'agent',
      department: 'IT Support',
      password: defaultPasswordHash,
    },
    {
      name: 'Elena Rostova',
      email: 'elena.admin@company.internal',
      role: 'admin',
      department: 'IT Administration',
      password: defaultPasswordHash,
    },
  ])

  const now = Date.now()
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000)

  await Ticket.insertMany([
    {
      ticketNumber: 'TKT-1001',
      title: 'VPN disconnects every 15 minutes on macOS',
      description:
        'Since the latest OS update, the corporate WireGuard VPN drops connection every 15 minutes and requires a manual reconnect.',
      status: 'in_progress',
      priority: 'high',
      category: 'network',
      createdBy: bob._id,
      assignedTo: priya._id,
      createdAt: hoursAgo(28),
      updatedAt: hoursAgo(4),
      comments: [
        {
          _id: new mongoose.Types.ObjectId(),
          author: priya._id,
          body: 'Hi Bob, I am checking the VPN gateway logs for your session. Could you share your WireGuard client version?',
          createdAt: hoursAgo(20),
        },
        {
          _id: new mongoose.Types.ObjectId(),
          author: bob._id,
          body: 'Running WireGuard 1.0.16 on macOS 15.1.',
          createdAt: hoursAgo(18),
        },
      ],
    },
    {
      ticketNumber: 'TKT-1002',
      title: 'Need Figma Enterprise license for new contractor',
      description:
        'Our new design contractor starts Monday and needs editor access to the Product Design Figma workspace.',
      status: 'open',
      priority: 'medium',
      category: 'it_access',
      createdBy: alice._id,
      assignedTo: null,
      createdAt: hoursAgo(12),
      updatedAt: hoursAgo(12),
      comments: [],
    },
    {
      ticketNumber: 'TKT-1003',
      title: 'Laptop battery swelling on MacBook Pro 16"',
      description:
        'The trackpad is slightly raised and the battery health shows "Service Recommended". Need a replacement unit.',
      status: 'open',
      priority: 'urgent',
      category: 'hardware',
      createdBy: bob._id,
      assignedTo: null,
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6),
      comments: [],
    },
    {
      ticketNumber: 'TKT-1004',
      title: 'Okta MFA reset after phone replacement',
      description:
        'Got a new phone and lost access to Okta Verify. Cannot log into internal dashboards.',
      status: 'waiting_on_user',
      priority: 'high',
      category: 'it_access',
      createdBy: alice._id,
      assignedTo: marcus._id,
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(10),
      comments: [
        {
          _id: new mongoose.Types.ObjectId(),
          author: marcus._id,
          body: 'I have reset your Okta MFA enrollment. Please check your backup email for the activation link and confirm once you are in.',
          createdAt: hoursAgo(10),
        },
      ],
    },
    {
      ticketNumber: 'TKT-1005',
      title: 'Update tax withholding details in payroll portal',
      description: 'The W-4 update button in the HR portal throws a 403 error when submitting.',
      status: 'resolved',
      priority: 'low',
      category: 'hr_payroll',
      createdBy: alice._id,
      assignedTo: priya._id,
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(24),
      comments: [
        {
          _id: new mongoose.Types.ObjectId(),
          author: priya._id,
          body: 'Synced your SSO role with the HR portal. Please try submitting again.',
          createdAt: hoursAgo(26),
        },
        {
          _id: new mongoose.Types.ObjectId(),
          author: alice._id,
          body: 'Worked! Thank you so much.',
          createdAt: hoursAgo(24),
        },
      ],
    },
  ])

  logger.info('Database seeded successfully')
}

const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isDirectRun) {
  await connectDB()
  await seedDatabase()
  await mongoose.disconnect()
  process.exit(0)
}
