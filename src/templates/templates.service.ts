import { Injectable } from '@nestjs/common';
import * as Handlebars from 'handlebars';
import { PrismaService } from '../prisma/prisma.service';
import { TemplateNotFoundException } from '../common/exceptions/domain.exceptions';

export interface RenderedTemplate {
  templateId: string;
  category: string;
  title: string;
  body: string;
  imageUrl: string | null;
  deepLink: string | null;
}

@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async render(
    key: string,
    data: Record<string, string>,
  ): Promise<RenderedTemplate> {
    const template = await this.prisma.notificationTemplate.findUnique({
      where: { key },
    });

    if (!template || !template.isActive) {
      throw new TemplateNotFoundException(key);
    }

    const compile = (source: string): string =>
      Handlebars.compile(source, { noEscape: true })(data);

    return {
      templateId:  template.id,
      category:    template.category,
      title:       compile(template.title),
      body:        compile(template.body),
      imageUrl:    template.imageUrl ?? null,
      deepLink:    template.deepLinkPath ? compile(template.deepLinkPath) : null,
    };
  }
}
