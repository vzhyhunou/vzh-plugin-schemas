import {
  Controller,
  Dependencies,
  Get,
  Put,
  Delete,
  Body,
  Post,
  Bind,
  Param,
  Query,
  UseFilters
} from '@nestjs/common';
import { ParamsPipe } from './params.pipe';
import { HttpExceptionFilter } from './schemas.filter';

@Controller('api')
@UseFilters(HttpExceptionFilter)
@Dependencies('SCHEMAS_SERVICE')
export class SchemasController {
  constructor(schemasService) {
    this.schemasService = schemasService;
  }

  @Post('resource/:resource')
  @Bind(Param('resource'), Body())
  create(resource, { dto }) {
    return this.schemasService.create(resource, dto);
  }

  @Put('resource/:resource/:id')
  @Bind(Param('resource'), Body())
  update(resource, { dto }) {
    return this.schemasService.update(resource, dto);
  }

  @Delete('resource/:resource/:id')
  @Bind(Param('resource'), Param('id'))
  removeById(resource, id) {
    return this.schemasService.removeById(resource, id);
  }

  @Delete('resource/:resource')
  @Bind(Param('resource'), Query(ParamsPipe))
  removeByIdIn(resource, { ids }) {
    return this.schemasService.removeByIdIn(resource, ids);
  }

  @Get('resource/:resource')
  @Bind(Param('resource'), Query(ParamsPipe))
  findAll(resource, { ids, ...rest }) {
    if (ids.length) {
      return this.schemasService.findByIdIn(resource, ids);
    }
    return this.schemasService.findAll(resource, rest);
  }

  @Get('resource/:resource/:id')
  @Bind(Param('resource'), Param('id'))
  findById(resource, id) {
    return this.schemasService.findById(resource, id);
  }
}
