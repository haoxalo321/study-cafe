import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { ENDPOINT_ACCESS, type EndpointAccess } from './decorators.js';

export const endpointAccessOf = (reflector: Reflector, ctx: ExecutionContext): EndpointAccess | undefined =>
  reflector.getAllAndOverride<EndpointAccess | undefined>(ENDPOINT_ACCESS, [
    ctx.getHandler(),
    ctx.getClass(),
  ]);
