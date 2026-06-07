import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';

export class SubmitRatingDto {
  @IsString()
  ratingTicket: string;

  @IsNumber()
  @Min(1)
  @Max(10)
  score: number;

  @IsString()
  @IsOptional()
  comment?: string;
}
