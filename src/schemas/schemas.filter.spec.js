import {
  ConflictException as NestConflictException,
  NotFoundException as NestNotFoundException,
} from '@nestjs/common';
import { ConflictException, NotFoundException } from './schemas.exception';
import { HttpExceptionFilter } from './schemas.filter';

function createHost() {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
    }),
  };
  return { host, response };
}

describe('HttpExceptionFilter', () => {
  const filter = new HttpExceptionFilter();

  it('maps the service NotFoundException to the Nest one', () => {
    const { host, response } = createHost();
    const nestException = new NestNotFoundException();

    filter.catch(new NotFoundException(), host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith(nestException.getResponse());
  });

  it('maps the service ConflictException to the Nest one', () => {
    const { host, response } = createHost();
    const nestException = new NestConflictException();

    filter.catch(new ConflictException(), host);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith(nestException.getResponse());
  });
});
