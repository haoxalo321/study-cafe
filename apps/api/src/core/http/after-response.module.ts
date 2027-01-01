import { Global, Module } from '@nestjs/common';
import { AFTER_RESPONSE } from '../../common/ports/after-response.port.js';
import { AfterResponseAdapter } from './after-response.adapter.js';

@Global()
@Module({
  providers: [{ provide: AFTER_RESPONSE, useClass: AfterResponseAdapter }],
  exports: [AFTER_RESPONSE],
})
export class AfterResponseModule {}
