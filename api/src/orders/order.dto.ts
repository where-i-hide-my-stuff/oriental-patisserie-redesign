import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, PaymentMethod, Receive } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Page } from '../common/page';
import { Text } from '../common/text';

// A real day, written 2030-01-05
const Day = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Write the day like 2030-01-05' }),
    IsISO8601({ strict: true }, { message: 'This day does not exist' }),
  );

export class OrderLineInput {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  @ApiProperty()
  itemId: number;

  @IsInt()
  @Min(1)
  @Max(1000)
  @ApiProperty()
  quantity: number;
}

// Only item ids and quantities: prices and the owner always come from the server
export class OrderInput {
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ArrayUnique((line: OrderLineInput) => line?.itemId)
  @ValidateNested({ each: true })
  @Type(() => OrderLineInput)
  @ApiProperty({ type: [OrderLineInput] })
  lines: OrderLineInput[];

  // A new random id for each order. Sending the same one again returns the first order
  @IsUUID()
  @ApiProperty()
  requestId: string;

  @IsIn(Object.values(PaymentMethod))
  @ApiProperty({ enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  // Number of the OMT, Whish or bank transfer, if already sent
  @IsOptional()
  @Text(0, 100)
  @ApiPropertyOptional()
  paymentReference?: string;

  @Text(1, 100)
  @ApiProperty()
  customerName: string;

  @Text(1, 30)
  @Matches(/^\+?[0-9][0-9 ()-]{5,19}$/, { message: 'Enter a valid phone number' })
  @ApiProperty()
  phone: string;

  // Left out: delivery
  @IsOptional()
  @IsIn(Object.values(Receive))
  @ApiPropertyOptional({ enum: Receive })
  receive?: Receive;

  // Only a delivery needs one
  @ValidateIf(({ receive }: OrderInput) => receive !== 'PICKUP')
  @Text(1, 300)
  @ApiPropertyOptional()
  address?: string;

  @IsOptional()
  @Day()
  @ApiPropertyOptional({ example: '2030-01-05' })
  neededOn?: string;

  // Long enough for the details of every cake in a basket (maxCakes in web/src/basket.ts)
  @IsOptional()
  @Text(0, 5000)
  @ApiPropertyOptional()
  note?: string;
}

// from: only orders that still need work, soonest first: new ones, and all others for that day or later
export class OrderPage extends Page {
  @IsOptional()
  @Day()
  @ApiPropertyOptional({ example: '2030-01-05' })
  from?: string;
}

export class OrderStatusInput {
  @IsIn([OrderStatus.PAID, OrderStatus.CANCELLED])
  @ApiProperty({ enum: [OrderStatus.PAID, OrderStatus.CANCELLED] })
  status: OrderStatus;
}

export class OrderId {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  @ApiProperty()
  id: number;
}
