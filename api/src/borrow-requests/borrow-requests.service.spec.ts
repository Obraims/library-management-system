import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

describe('BorrowRequestsService', () => {
  const request = {
    id: 'request-1',
    bookId: 'book-1',
    status: BorrowStatus.PENDING,
    dueDate: new Date('2026-10-01T12:00:00Z'),
    returnDate: null,
    fineAmount: 0,
  };
  const transaction = {
    borrowRequest: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    book: {
      updateMany: jest.fn(),
      update: jest.fn(),
    },
  };
  const prisma = {
    $transaction: jest.fn((callback) => callback(transaction)),
  };
  let service: BorrowRequestsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    transaction.borrowRequest.findUnique.mockResolvedValue(request);
    transaction.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
    transaction.borrowRequest.update.mockResolvedValue({ id: request.id });
    transaction.book.updateMany.mockResolvedValue({ count: 1 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BorrowRequestsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = moduleRef.get(BorrowRequestsService);
  });

  it('reserves one available copy when a request is approved', async () => {
    await service.updateStatus(request.id, { status: BorrowStatus.APPROVED });

    expect(transaction.book.updateMany).toHaveBeenCalledWith({
      where: { id: request.bookId, availableCopies: { gt: 0 } },
      data: { availableCopies: { decrement: 1 } },
    });
  });

  it('records a late return, calculates its fine, and restores a copy', async () => {
    transaction.borrowRequest.findUnique.mockResolvedValue({
      ...request,
      status: BorrowStatus.APPROVED,
    });

    await service.updateStatus(request.id, {
      status: BorrowStatus.RETURNED,
      returnDate: '2026-10-04T12:00:00Z',
    });

    expect(transaction.book.update).toHaveBeenCalledWith({
      where: { id: request.bookId },
      data: { availableCopies: { increment: 1 } },
    });
    expect(transaction.borrowRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          returnDate: new Date('2026-10-04T12:00:00Z'),
          fineAmount: 3,
        },
      }),
    );
  });

  it('does not allow a returned request to be returned twice', async () => {
    transaction.borrowRequest.findUnique.mockResolvedValue({
      ...request,
      status: BorrowStatus.RETURNED,
    });

    await expect(
      service.updateStatus(request.id, { status: BorrowStatus.RETURNED }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction.book.update).not.toHaveBeenCalled();
  });

  it('does not approve a request when no copies remain', async () => {
    transaction.book.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateStatus(request.id, { status: BorrowStatus.APPROVED }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
