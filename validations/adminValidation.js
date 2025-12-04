const Joi = require('joi');

exports.validateAdmin = (data) => {
    const schema = Joi.object({
        username: Joi.string().min(3).required(),
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required(),
        role: Joi.string().valid('admin', 'super_admin').required(),
    });
    const { error } = schema.validate(data);
    if (error) throw new Error(error.details[0].message);
};
