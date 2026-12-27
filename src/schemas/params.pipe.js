import { Injectable } from '@nestjs/common';

@Injectable()
export class ParamsPipe {
  transform({ ids = [], page, size, sort = [], ...rest }) {
    return {
      ids: Array.isArray(ids) ? ids : [ids],
      page: Number(page) || 0,
      size: Number(size) || 20,
      sort: Object.fromEntries(
        ((sort) => sort.map((s) => s.split(',')))(
          Array.isArray(sort) ? sort : [sort]
        )
      ),
      ...rest
    };
  }
}
