import { IsEnum, IsNotEmpty, IsOptional, IsDateString } from 'class-validator';
import { BorrowStatus } from '@prisma/client';

export class UpdateBorrowStatusDto {
  @IsEnum(BorrowStatus)
  @IsNotEmpty()
  status: BorrowStatus;

  @IsOptional()
  @IsDateString()
  returnDate?: string;
}
