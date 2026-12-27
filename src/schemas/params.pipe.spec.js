import { ParamsPipe } from './params.pipe';

describe('ParamsPipe', () => {
  const pipe = new ParamsPipe();

  it('applies defaults for missing params', () => {
    expect(pipe.transform({})).toEqual({
      ids: [],
      page: 0,
      size: 20,
      sort: {},
    });
  });

  it('wraps a single id into a list', () => {
    expect(pipe.transform({ ids: '5' }).ids).toEqual(['5']);
  });

  it('keeps a list of ids', () => {
    expect(pipe.transform({ ids: ['5', '7'] }).ids).toEqual(['5', '7']);
  });

  it('converts a sort param into an order map', () => {
    expect(pipe.transform({ sort: 'name,asc' }).sort).toEqual({
      name: 'asc',
    });
  });

  it('converts several sort params into an order map', () => {
    expect(pipe.transform({ sort: ['name,asc', 'id,desc'] }).sort).toEqual({
      name: 'asc',
      id: 'desc',
    });
  });

  it('converts page and size to numbers', () => {
    expect(pipe.transform({ page: '2', size: '10' })).toMatchObject({
      page: 2,
      size: 10,
    });
  });

  it('falls back to defaults for invalid page and size', () => {
    expect(pipe.transform({ page: 'abc', size: 'abc' })).toMatchObject({
      page: 0,
      size: 20,
    });
  });

  it('keeps filter params', () => {
    expect(pipe.transform({ name: 'Alice', active: 'true' })).toEqual({
      ids: [],
      page: 0,
      size: 20,
      sort: {},
      name: 'Alice',
      active: 'true',
    });
  });
});
