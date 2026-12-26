import { Catch, NotFoundException, ConflictException } from '@nestjs/common';
import {
  NotFoundException as ServiceNotFoundException,
  ConflictException as ServiceConflictException
} from './schemas.exception';

@Catch(ServiceNotFoundException, ServiceConflictException)
export class HttpExceptionFilter {
  catch(exception, host) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const e =
      exception instanceof ServiceNotFoundException
        ? new NotFoundException()
        : new ConflictException();

    response.status(e.getStatus()).json(e.getResponse());
  }
}
