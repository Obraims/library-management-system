import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowStatusDto } from './dto/update-borrow-status.dto';
import { calculateFine } from './fine-calculator';

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    if (book.availableCopies <= 0) {
      throw new BadRequestException('No available copies remaining for this book');
    }

    const requestDate = new Date();
    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: dto.bookId,
        requestDate,
        dueDate,
        status: 'PENDING',
      },
      include: {
        book: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  }

  async updateStatus(id: string, dto: UpdateBorrowStatusDto) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.borrowRequest.findUnique({ where: { id } });
      if (!request) {
        throw new NotFoundException('Borrow request not found');
      }

      const allowedTransitions: Partial<Record<BorrowStatus, BorrowStatus[]>> = {
        [BorrowStatus.PENDING]: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
        [BorrowStatus.APPROVED]: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
        [BorrowStatus.OVERDUE]: [BorrowStatus.RETURNED],
      };

      if (!allowedTransitions[request.status]?.includes(dto.status)) {
        throw new BadRequestException(
          `Cannot change borrow request from ${request.status} to ${dto.status}`,
        );
      }

      const transition = await tx.borrowRequest.updateMany({
        where: { id, status: request.status },
        data: { status: dto.status },
      });
      if (transition.count !== 1) {
        throw new ConflictException('Borrow request status changed; reload and try again');
      }

      let returnDate: Date | null = null;
      let fineAmount = request.fineAmount;

      if (dto.status === BorrowStatus.APPROVED) {
        const inventoryUpdate = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (inventoryUpdate.count !== 1) {
          throw new ConflictException('No available copies remain for this book');
        }
      } else if (dto.status === BorrowStatus.RETURNED) {
        returnDate = dto.returnDate ? new Date(dto.returnDate) : new Date();
        fineAmount = calculateFine(request.dueDate, returnDate, 1.0);
        await tx.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });
      }

      return tx.borrowRequest.update({
        where: { id },
        data: { returnDate, fineAmount },
        include: {
          book: true,
          user: { select: { id: true, name: true, email: true, role: true } },
        },
      });
    });
  }

  async findAll() {
    return this.prisma.borrowRequest.findMany({
      include: {
        book: true,
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUser(userId: string) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}
