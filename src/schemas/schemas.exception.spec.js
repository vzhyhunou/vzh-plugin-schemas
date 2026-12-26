import { ConflictException, NotFoundException } from './schemas.exception';

describe('NotFoundException', () => {
  it('is an error with a message', () => {
    const exception = new NotFoundException();

    expect(exception).toBeInstanceOf(Error);
    expect(exception.message).toBe('Not Found');
  });
});

describe('ConflictException', () => {
  it('is an error with a message', () => {
    const exception = new ConflictException();

    expect(exception).toBeInstanceOf(Error);
    expect(exception.message).toBe('Conflict');
  });
});
