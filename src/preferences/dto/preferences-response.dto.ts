import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PreferencesResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() userId: string;

  @ApiProperty() pushEnabled: boolean;
  @ApiProperty() inAppEnabled: boolean;

  @ApiProperty() pushNewFollower: boolean;
  @ApiProperty() pushNewLike: boolean;
  @ApiProperty() pushNewComment: boolean;
  @ApiProperty() pushNewMessage: boolean;
  @ApiProperty() pushMentions: boolean;
  @ApiProperty() pushVideoProcessed: boolean;
  @ApiProperty() pushSystem: boolean;

  @ApiProperty() inAppNewFollower: boolean;
  @ApiProperty() inAppNewLike: boolean;
  @ApiProperty() inAppNewComment: boolean;
  @ApiProperty() inAppMentions: boolean;
  @ApiProperty() inAppSystem: boolean;

  @ApiProperty() quietHoursEnabled: boolean;
  @ApiPropertyOptional({ nullable: true }) quietHoursStart: number | null;
  @ApiPropertyOptional({ nullable: true }) quietHoursEnd: number | null;
  @ApiProperty() timezone: string;

  @ApiProperty() updatedAt: Date;
}
