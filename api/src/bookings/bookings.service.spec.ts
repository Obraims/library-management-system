import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  const prisma = {
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn() },
  };
  let service: BookingsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.space.findUnique.mockResolvedValue({ id: 'space-1' });
    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(BookingsService);
  });

  it('rejects an overlapping booking before creating it', async () => {
    prisma.booking.findFirst.mockResolvedValue({ id: 'existing-booking' });

    await expect(
      service.create('user-1', {
        spaceId: 'space-1',
        date: '2026-12-01T00:00:00.000Z',
        startTime: '2026-12-01T09:00:00.000Z',
        endTime: '2026-12-01T10:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 'space-1',
        date: new Date('2026-12-01T00:00:00.000Z'),
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        AND: [
          { startTime: { lt: new Date('2026-12-01T10:00:00.000Z') } },
          { endTime: { gt: new Date('2026-12-01T09:00:00.000Z') } },
        ],
      },
    });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });
});
