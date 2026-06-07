import { IsString, IsNumber, Min, Max } from 'class-validator';

export class CreateRatingRoundDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNumber()
  @Min(1)
  @Max(10)
  scoreMin: number;

  @IsNumber()
  @Min(1)
  @Max(10)
  scoreMax: number;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;
}
