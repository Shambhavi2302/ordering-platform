import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './user.schema';
import { Model } from 'mongoose';

@Injectable()
export class UsersService {
    constructor(@InjectModel(User.name) private model: Model<UserDocument>){}

    async findByEmail(email:string){
        return await this.model.findOne({email});
    }

    async createUser(name:string,password:string,email:string){
        return await this.model.create({name,email,password});
    }
}
