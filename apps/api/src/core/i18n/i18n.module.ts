import { Global, Module } from '@nestjs/common';
import { TRANSLATOR } from '../../common/ports/translator.port.js';
import { IcuTranslator } from './icu-translator.js';

@Global()
@Module({ providers: [{ provide: TRANSLATOR, useClass: IcuTranslator }], exports: [TRANSLATOR] })
export class I18nModule {}
