const socketio = require('socket.io');
const jwt = require('jsonwebtoken');
const SlotHold = require('./models/SlotHold');
const Booking = require('./models/Booking');
const { timeToMinutes, minutesToTime } = require('./utils/timeHelpers');

let io;

const initSocket = (server) => {
  io = socketio(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Authentication Middleware for Socket.IO
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`New client connected: ${socket.id} (User: ${socket.user.id})`);

    socket.on('joinServiceRoom', (serviceId) => {
      socket.join(`service:${serviceId}`);
      console.log(`Socket ${socket.id} joined room: service:${serviceId}`);
    });

    socket.on('leaveServiceRoom', (serviceId) => {
      socket.leave(`service:${serviceId}`);
      console.log(`Socket ${socket.id} left room: service:${serviceId}`);
    });

    socket.on('joinUserRoom', (userId) => {
      if (socket.user.id === userId) {
        socket.join(`user:${userId}`);
        console.log(`User ${userId} joined their notification room`);
      }
    });

    socket.on('joinAdminRoom', () => {
      if (socket.user.role === 'admin') {
        socket.join('adminUpdates');
        console.log(`Admin ${socket.user.id} joined admin room`);
      }
    });

    socket.on('holdSlot', async (payload) => {
      const { appointmentId, date, startTime, endTime, providerId, resourceId, capacity } = payload;
      const customerId = socket.user.id;

      const startMin = timeToMinutes(startTime);
      const endMin = timeToMinutes(endTime);
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);

      try {
        // 1. Find and clear existing holds for this user in this appointment
        const existingUserHolds = await SlotHold.find({ customerId, appointmentId });
        for (const hold of existingUserHolds) {
          io.to(`service:${appointmentId}`).emit('slotReleased', {
            serviceId: appointmentId,
            date: new Date(hold.date).toISOString().split('T')[0],
            startTime: minutesToTime(hold.startTime),
            endTime: minutesToTime(hold.endTime),
          });
        }
        await SlotHold.deleteMany({ customerId, appointmentId });

        // 2. Check if already booked (Granular check)
        const bookingQuery = {
          service: appointmentId,
          date: targetDate,
          startTime: startMin,
          status: { $nin: ['cancelled', 'rejected'] },
        };
        if (providerId) bookingQuery.provider = providerId;
        if (resourceId) bookingQuery.resource = resourceId;

        const existingBooking = await Booking.findOne(bookingQuery);

        if (existingBooking) {
          return socket.emit('error', { message: 'Slot is already booked' });
        }

        // 3. Check if already held by someone else (Granular check)
        const holdQuery = {
          appointmentId,
          date: targetDate,
          startTime: startMin,
          status: 'hold',
        };
        if (providerId) holdQuery.providerId = providerId;
        if (resourceId) holdQuery.resourceId = resourceId;

        const existingHold = await SlotHold.findOne(holdQuery);

        if (existingHold) {
          return socket.emit('error', { message: 'Slot is already on hold by another user' });
        }

        // 4. Create new hold
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        const newHold = await SlotHold.create({
          appointmentId,
          serviceId: appointmentId,
          customerId,
          date: targetDate,
          startTime: startMin,
          endTime: endMin,
          providerId: providerId || null,
          resourceId: resourceId || null,
          capacity: capacity || 1,
          expiresAt,
          socketId: socket.id,
        });

        // 5. Notify everyone in the room
        io.to(`service:${appointmentId}`).emit('slotHeld', {
          holdId: newHold._id,
          serviceId: appointmentId,
          date: new Date(targetDate).toISOString().split('T')[0],
          startTime: minutesToTime(startMin),
          endTime: minutesToTime(endMin),
          expiresAt,
          heldBy: customerId,
        });

        socket.emit('holdSuccess', { holdId: newHold._id, expiresAt });
      } catch (error) {
        console.error('Hold slot error:', error);
        socket.emit('error', { message: error.code === 11000 ? 'Slot is already on hold' : 'Failed to hold slot' });
      }
    });

    socket.on('releaseSlot', async (payload) => {
      const { appointmentId, date, startTime } = payload;
      const customerId = socket.user.id;

      const startMin = timeToMinutes(startTime);
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);

      try {
        const hold = await SlotHold.findOneAndDelete({
          appointmentId,
          date: targetDate,
          startTime: startMin,
          customerId,
        });

        if (hold) {
          io.to(`service:${appointmentId}`).emit('slotReleased', {
            serviceId: appointmentId,
            date: new Date(targetDate).toISOString().split('T')[0],
            startTime: minutesToTime(startMin),
            endTime: minutesToTime(hold.endTime),
          });
        }
      } catch (error) {
        console.error('Release slot error:', error);
      }
    });

    socket.on('disconnect', async () => {
      console.log(`Client disconnected: ${socket.id}`);
      try {
        const holds = await SlotHold.find({ socketId: socket.id });
        for (const hold of holds) {
          io.to(`service:${hold.appointmentId.toString()}`).emit('slotReleased', {
            serviceId: hold.appointmentId,
            date: new Date(hold.date).toISOString().split('T')[0],
            startTime: minutesToTime(hold.startTime),
            endTime: minutesToTime(hold.endTime),
          });
        }
        await SlotHold.deleteMany({ socketId: socket.id });
      } catch (error) {
        console.error('Disconnect cleanup error:', error);
      }
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

module.exports = { initSocket, getIO };
