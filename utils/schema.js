const Joi = require('joi');
module.exports.listingSchemaValidation = Joi.object({
    title: Joi.string().required(),
    description: Joi.string().required(),
    price: Joi.number().required().min(0),
    location: Joi.string().required(),
    country: Joi.string().required(),
    image: Joi.object({
        url: Joi.string().allow("").optional()
    }).optional()
}).required();