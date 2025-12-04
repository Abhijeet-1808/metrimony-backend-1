const Joi = require('joi');

exports.validateRegister = (data) => {
    const schema = Joi.object({
        name: Joi.string().min(3).required(),
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required(),
        gender: Joi.string().valid('male', 'female', 'other').required(),
    });
    const { error } = schema.validate(data);
    if (error) throw new Error(error.details[0].message);
};

exports.validateLogin = (data) => {
    const schema = Joi.object({
        email: Joi.string().email().required(),
        password: Joi.string().required(),
    });
    const { error } = schema.validate(data);
    if (error) throw new Error(error.details[0].message);
};
